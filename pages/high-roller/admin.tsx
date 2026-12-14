import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
	Alert,
	Box,
	Button,
	Chip,
	Divider,
	FormControl,
	IconButton,
	InputLabel,
	MenuItem,
	Paper,
	Select,
	Stack,
	Tab,
	Tabs,
	TextField,
	Typography,
} from '@mui/material';
import Head from 'next/head';
import PrintIcon from '@mui/icons-material/Print';
import DownloadIcon from '@mui/icons-material/Download';
import RefreshIcon from '@mui/icons-material/Refresh';
import {gold, highRollerRoom, siteTitle} from '../../src/config';
import {adminAction, adminLogin, adminRoster, adminUpdateSlot, listSlots, mockMode} from '../../src/lib/hrr/api';
import {AdminAction, HrSlot, HrSlotWithRoster, HrSignup} from '../../src/lib/hrr/types';
import {endOfSession, formatClock, formatCountdown, zonedToUtc} from '../../src/lib/hrr/time';

const tokenKey = 'summitctf_hrr_admin_token';
const actorKey = 'summitctf_hrr_admin_actor';
const queueKey = 'summitctf_hrr_pending_actions';

type QueuedAction = {action: AdminAction; token: string};

const statusColor: Record<string, string> = {
	booked: gold.base,
	checked_in: '#7fb069',
	checked_out: '#6f9fd8',
	no_show: '#e05a4d',
};

const statusLabel: Record<string, string> = {
	booked: 'BOOKED',
	checked_in: 'IN THE ROOM',
	checked_out: 'DONE',
	no_show: 'NO SHOW',
};

export default function HighRollerAdmin() {
	const [token, setToken] = useState<string>();
	const [actor, setActor] = useState('');
	const [passcode, setPasscode] = useState('');
	const [loginError, setLoginError] = useState<string>();
	const [loggingIn, setLoggingIn] = useState(false);

	const [dayIndex, setDayIndex] = useState(0);
	const [roster, setRoster] = useState<HrSlotWithRoster[]>([]);
	const [allSlots, setAllSlots] = useState<HrSlot[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string>();
	const [notice, setNotice] = useState<string>();
	const [now, setNow] = useState<Date>(() => new Date());
	const [queued, setQueued] = useState<QueuedAction[]>([]);
	const [online, setOnline] = useState(true);

	const days = highRollerRoom.days;
	const activeDay = days[dayIndex];

	// Restore the console session and any queued actions.
	useEffect(() => {
		try {
			const storedToken = window.sessionStorage.getItem(tokenKey);
			const storedActor = window.sessionStorage.getItem(actorKey);
			const storedQueue = window.localStorage.getItem(queueKey);

			if (storedToken) {
				setToken(storedToken);
			}

			if (storedActor) {
				setActor(storedActor);
			}

			if (storedQueue) {
				setQueued(JSON.parse(storedQueue) as QueuedAction[]);
			}
		} catch {
			// No stored session
		}
	}, []);

	// Clock for the countdowns.
	useEffect(() => {
		const timer = window.setInterval(() => {
			setNow(new Date());
		}, 1000);

		return () => {
			window.clearInterval(timer);
		};
	}, []);

	// Connection state + replay of queued actions.
	useEffect(() => {
		const handleOnline = () => {
			setOnline(true);
		};

		const handleOffline = () => {
			setOnline(false);
		};

		window.addEventListener('online', handleOnline);
		window.addEventListener('offline', handleOffline);
		setOnline(window.navigator.onLine);

		return () => {
			window.removeEventListener('online', handleOnline);
			window.removeEventListener('offline', handleOffline);
		};
	}, []);

	const persistQueue = (value: QueuedAction[]) => {
		setQueued(value);

		try {
			window.localStorage.setItem(queueKey, JSON.stringify(value));
		} catch {
			// Queue is best effort
		}
	};

	const refresh = useCallback(async (sessionToken: string, day: string) => {
		const result = await adminRoster(sessionToken, day);

		if (result.ok && result.data) {
			setRoster(result.data);
			setError(undefined);
		} else {
			setError(result.error ?? 'Could not load the roster.');
		}
	}, []);

	// Load the roster when the console opens or the day changes.
	useEffect(() => {
		if (!token) {
			return;
		}

		setLoading(true);
		void refresh(token, activeDay.date).finally(() => {
			setLoading(false);
		});

		void listSlots().then(result => {
			if (result.ok && result.data) {
				setAllSlots(result.data);
			}
		});
	}, [token, activeDay.date, refresh]);

	// Replay anything that was queued while the network was down.
	useEffect(() => {
		if (queued.length === 0 || !online) {
			return;
		}

		const replay = async () => {
			const remaining: QueuedAction[] = [];

			for (const item of queued) {
				// eslint-disable-next-line no-await-in-loop
				const result = await adminAction(item.token, item.action);

				if (!result.ok) {
					remaining.push(item);
				}
			}

			if (remaining.length !== queued.length) {
				persistQueue(remaining);
				setNotice('Queued actions synced.');
			}
		};

		void replay();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [online]);

	const handleLogin = async () => {
		setLoggingIn(true);
		setLoginError(undefined);

		const result = await adminLogin(passcode, actor);
		setLoggingIn(false);

		if (!result.ok || !result.data) {
			setLoginError(result.error ?? 'Invalid passcode.');

			return;
		}

		setToken(result.data.token);
		setActor(result.data.actor);
		setPasscode('');

		try {
			window.sessionStorage.setItem(tokenKey, result.data.token);
			window.sessionStorage.setItem(actorKey, result.data.actor);
		} catch {
			// Session storage is a convenience
		}
	};

	const handleLogout = () => {
		setToken(undefined);
		setRoster([]);

		try {
			window.sessionStorage.removeItem(tokenKey);
			window.sessionStorage.removeItem(actorKey);
		} catch {
			// ignore
		}
	};

	const runAction = async (action: AdminAction) => {
		if (!token) {
			return;
		}

		if (!window.navigator.onLine) {
			persistQueue([...queued, {action, token}]);
			setNotice('No connection — the action was queued and will sync when you are back online.');

			return;
		}

		const result = await adminAction(token, action);

		if (!result.ok) {
			setError(result.error ?? 'That action failed.');

			return;
		}

		setError(undefined);
		setNotice(undefined);
		await refresh(token, activeDay.date);
	};

	const toggleSlot = async (slot: HrSlotWithRoster) => {
		if (!token) {
			return;
		}

		const result = await adminUpdateSlot(token, slot.id, {isOpen: !slot.isOpen});

		if (!result.ok) {
			setError(result.error ?? 'Could not update that session.');

			return;
		}

		setError(undefined);
		await refresh(token, activeDay.date);
	};

	const exportCsv = () => {
		const rows = [['day', 'session', 'table', 'crew', 'affiliation', 'players', 'status', 'code', 'checked_in', 'checked_out']];

		for (const slot of roster) {
			for (const signup of slot.signups) {
				rows.push([
					slot.day,
					`${slot.startTime} (${slot.durationMinutes}m)`,
					String(signup.tableNo),
					signup.teamName,
					signup.affiliation ?? '',
					signup.members.join(' / '),
					signup.status,
					signup.confirmationCode,
					signup.checkedInAt ?? '',
					signup.checkedOutAt ?? '',
				]);
			}
		}

		const csv = rows.map(row => row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');
		const blob = new Blob([csv], {type: 'text/csv'});
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = `high-roller-room-${activeDay.date}.csv`;
		document.body.append(link);
		link.click();
		link.remove();
		URL.revokeObjectURL(url);
	};

	const inTheRoom = useMemo(
		() => roster.flatMap(slot => slot.signups
			.filter(signup => signup.status === 'checked_in')
			.map(signup => ({slot, signup}))),
		[roster],
	);

	const countdownFor = (slot: HrSlotWithRoster, signup: HrSignup): string => {
		const start = signup.checkedInAt ? new Date(signup.checkedInAt) : zonedToUtc(slot.day, slot.startTime);
		const end = new Date(start.getTime() + (slot.durationMinutes * 60 * 1000));
		const remaining = end.getTime() - now.getTime();

		if (remaining <= 0) {
			return 'TIME';
		}

		return formatCountdown(remaining);
	};

	if (!token) {
		return (
			<Box sx={{maxWidth: 520, mx: 'auto', px: 2, py: 8}}>
				<Head>
					<title>{`Door console — ${siteTitle}`}</title>
					<meta name='robots' content='noindex'/>
				</Head>

				<Paper className='house-frame' sx={{p: 4}}>
					<Stack spacing={3}>
						<Box textAlign='center'>
							<Typography className='suits' variant='h6' sx={{mb: 1}}>
								♠ ♥ ♣ ♦
							</Typography>
							<Typography variant='h4' className='gold-text'>
								DOOR CONSOLE
							</Typography>
							<Typography variant='body2' sx={{color: 'text.secondary', mt: 1}}>
								High Roller Room · SummitCTF 2027
							</Typography>
						</Box>

						{loginError && (
							<Alert severity='error' sx={{fontFamily: 'monospace', fontSize: '0.8rem'}}>
								{loginError}
							</Alert>
						)}

						<TextField
							fullWidth
							autoFocus
							label='Console passcode'
							type='password'
							value={passcode}
							onChange={event => {
								setPasscode(event.target.value);
							}}
							onKeyDown={event => {
								if (event.key === 'Enter') {
									void handleLogin();
								}
							}}
						/>

						<TextField
							fullWidth
							label='Your name (for the door log)'
							value={actor}
							helperText='The passcode is shared, so the log records who says they did what.'
							onChange={event => {
								setActor(event.target.value);
							}}
						/>

						<Button
							variant='contained' disabled={loggingIn || !passcode} onClick={() => {
								void handleLogin();
							}}
						>
							{loggingIn ? 'CHECKING…' : 'OPEN THE DOOR'}
						</Button>

						{mockMode && (
							<Alert severity='info' sx={{fontFamily: 'monospace', fontSize: '0.75rem'}}>
								Demo mode — any passcode of 4+ characters works and bookings live in this browser.
							</Alert>
						)}
					</Stack>
				</Paper>
			</Box>
		);
	}

	return (
		<Box sx={{maxWidth: 1200, mx: 'auto', px: {xs: 2, md: 3}, py: 4}}>
			<Head>
				<title>{`Door console — ${siteTitle}`}</title>
				<meta name='robots' content='noindex'/>
			</Head>

			<Stack spacing={3}>
				<Box sx={{display: 'flex', flexWrap: 'wrap', gap: 2, justifyContent: 'space-between', alignItems: 'center'}}>
					<Box>
						<Typography variant='h4' className='gold-text'>
							DOOR CONSOLE
						</Typography>
						<Typography variant='body2' sx={{color: 'text.secondary', letterSpacing: '0.1em'}}>
							THE HIGH ROLLER ROOM · {actor.toUpperCase()}
						</Typography>
					</Box>
					<Stack direction='row' spacing={1}>
						<IconButton
							aria-label='Refresh roster' onClick={() => {
								void refresh(token, activeDay.date);
							}}
						>
							<RefreshIcon sx={{color: gold.base}}/>
						</IconButton>
						<Button variant='outlined' size='small' startIcon={<DownloadIcon/>} onClick={exportCsv}>
							CSV
						</Button>
						<Button
							variant='outlined' size='small' startIcon={<PrintIcon/>}
							onClick={() => {
								window.print();
							}}
						>
							PRINT
						</Button>
						<Button variant='text' size='small' onClick={handleLogout}>
							SIGN OUT
						</Button>
					</Stack>
				</Box>

				{!online && (
					<Alert severity='warning' sx={{fontFamily: 'monospace', fontSize: '0.8rem'}}>
						You are offline. Check-ins are queued locally ({queued.length} waiting) and sync when the connection returns.
					</Alert>
				)}

				{queued.length > 0 && online && (
					<Alert severity='info' sx={{fontFamily: 'monospace', fontSize: '0.8rem'}}>
						{queued.length} queued action(s) waiting to sync.
					</Alert>
				)}

				{notice && (
					<Alert
						severity='success' sx={{fontFamily: 'monospace', fontSize: '0.8rem'}} onClose={() => {
							setNotice(undefined);
						}}
					>
						{notice}
					</Alert>
				)}

				{error && (
					<Alert
						severity='error' sx={{fontFamily: 'monospace', fontSize: '0.8rem'}} onClose={() => {
							setError(undefined);
						}}
					>
						{error}
					</Alert>
				)}

				<Paper sx={{p: 2, borderColor: 'rgba(212,175,55,0.4)'}}>
					<Typography variant='h6' sx={{mb: 1}}>
						In the room right now
					</Typography>
					{inTheRoom.length === 0 ? (
						<Typography variant='body2' sx={{color: 'text.secondary'}}>
							Nobody is at a table. The house is quiet.
						</Typography>
					) : (
						<Stack direction='row' spacing={1.5} flexWrap='wrap'>
							{inTheRoom.map(({slot, signup}) => (
								<Chip
									key={signup.id}
									label={`${signup.teamName} · T${signup.tableNo} · ${countdownFor(slot, signup)}`}
									sx={{
										color: gold.bright,
										border: '1px solid rgba(212,175,55,0.45)',
										backgroundColor: 'rgba(212,175,55,0.08)',
										fontWeight: 700,
									}}
								/>
							))}
						</Stack>
					)}
				</Paper>

				<Tabs
					value={dayIndex}
					onChange={(_event, value: number) => {
						setDayIndex(value);
					}}
				>
					{days.map(day => (
						<Tab key={day.id} label={`${day.label.toUpperCase()} · ${day.pretty.toUpperCase()}`}/>
					))}
				</Tabs>

				{loading && (
					<Typography variant='body2' sx={{color: 'text.secondary'}}>
						Loading the roster…
					</Typography>
				)}

				<Stack spacing={2}>
					{roster.map(slot => (
						<Paper key={slot.id} className='table-shell' sx={{p: 2}}>
							<Box sx={{display: 'flex', flexWrap: 'wrap', gap: 1.5, justifyContent: 'space-between', alignItems: 'center', mb: 1.5}}>
								<Box>
									<Typography variant='h6' className='gold-glow'>
										{formatClock(slot.startTime)} – {endOfSession(slot.startTime, slot.durationMinutes)}
									</Typography>
									<Typography variant='caption' sx={{color: 'text.secondary', letterSpacing: '0.12em'}}>
										{slot.tablesCount} TABLES · {slot.signups.length} CREW BOOKED {slot.isOpen ? '' : '· CLOSED'}
									</Typography>
								</Box>
								<Button
									size='small'
									variant='outlined'
									onClick={() => {
										void toggleSlot(slot);
									}}
								>
									{slot.isOpen ? 'CLOSE SESSION' : 'OPEN SESSION'}
								</Button>
							</Box>

							<Box sx={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 1.5}}>
								{Array.from({length: slot.tablesCount}, (_, index) => index + 1).map(tableNo => {
									const signup = slot.signups.find(candidate => candidate.tableNo === tableNo);

									return (
										<Box
											key={tableNo}
											sx={{
												border: '1px solid rgba(212,175,55,0.25)',
												backgroundColor: signup ? 'rgba(212,175,55,0.05)' : 'rgba(0,0,0,0.3)',
												p: 1.5,
											}}
										>
											<Typography variant='caption' sx={{color: gold.base, letterSpacing: '0.16em'}}>
												TABLE {tableNo}
											</Typography>
											{!signup && (
												<Typography variant='body2' sx={{color: 'text.disabled', mt: 0.5}}>
													Open seat
												</Typography>
											)}
											{signup && (
												<Stack spacing={1} sx={{mt: 0.5}}>
													<Typography variant='body1' sx={{fontWeight: 700, color: gold.bright}}>
														{signup.teamName}
													</Typography>
													<Typography variant='caption' sx={{color: 'text.secondary'}}>
														{signup.members.join(', ')}
													</Typography>
													<Typography variant='caption' sx={{color: 'text.secondary'}}>
														{signup.affiliation ?? '—'} · {signup.contactEmail}
													</Typography>
													<Box sx={{display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap'}}>
														<Chip
															size='small'
															label={statusLabel[signup.status] ?? signup.status}
															sx={{
																fontSize: '0.62rem',
																height: 20,
																color: statusColor[signup.status] ?? gold.base,
																border: `1px solid ${statusColor[signup.status] ?? gold.base}`,
																backgroundColor: 'transparent',
															}}
														/>
														<Typography variant='caption' sx={{color: 'text.secondary', letterSpacing: '0.1em'}}>
															{signup.confirmationCode}
														</Typography>
														{signup.status === 'checked_in' && (
															<Typography variant='caption' className='gold-glow' sx={{fontWeight: 700}}>
																{countdownFor(slot, signup)}
															</Typography>
														)}
													</Box>
													<Box sx={{display: 'flex', gap: 0.5, flexWrap: 'wrap'}}>
														{signup.status !== 'checked_in' && signup.status !== 'checked_out' && (
															<Button
																size='small' variant='contained' onClick={() => {
																	void runAction({kind: 'check_in', signupId: signup.id});
																}}
															>
																CHECK IN
															</Button>
														)}
														{signup.status === 'checked_in' && (
															<Button
																size='small' variant='contained' onClick={() => {
																	void runAction({kind: 'check_out', signupId: signup.id});
																}}
															>
																CHECK OUT
															</Button>
														)}
														{signup.status !== 'checked_out' && (
															<Button
																size='small' variant='text' sx={{color: '#c9736a'}}
																onClick={() => {
																	void runAction({kind: 'no_show', signupId: signup.id});
																}}
															>
																NO SHOW
															</Button>
														)}
														<FormControl size='small' sx={{minWidth: 130}}>
															<InputLabel id={`move-${signup.id}-label`}>MOVE TO</InputLabel>
															<Select
																labelId={`move-${signup.id}-label`}
																label='Move to'
																value=''
																onChange={event => {
																	void runAction({kind: 'move', signupId: signup.id, slotId: event.target.value});
																}}
															>
																{allSlots
																	.filter(candidate => candidate.id !== slot.id && candidate.isOpen)
																	.map(candidate => (
																		<MenuItem key={candidate.id} value={candidate.id}>
																			{candidate.day} · {formatClock(candidate.startTime)}
																		</MenuItem>
																	))}
															</Select>
														</FormControl>
													</Box>
												</Stack>
											)}
										</Box>
									);
								})}
							</Box>
						</Paper>
					))}
				</Stack>

				<Divider/>
				<Typography variant='caption' sx={{color: 'text.secondary', textAlign: 'center'}}>
					High Roller Room console · every check-in is written to the door log · {highRollerRoom.warning}
				</Typography>
			</Stack>
		</Box>
	);
}
