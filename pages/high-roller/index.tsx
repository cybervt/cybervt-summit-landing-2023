import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
	Alert,
	Box,
	Button,
	CircularProgress,
	Divider,
	Link as MuiLink,
	Paper,
	Stack,
	Tab,
	Tabs,
	TextField,
	Typography,
} from '@mui/material';
import Head from 'next/head';
import Link from 'next/link';
import {gold, highRollerRoom, siteTitle} from '../../src/config';
import {bookSeat, cancelBooking, listSlots, lookupBooking, mockMode} from '../../src/lib/hrr/api';
import {BookSeatInput, HrBooking, HrSlot} from '../../src/lib/hrr/types';
import RulesPanel from '../../components/high-roller/rules-panel';
import SessionBoard from '../../components/high-roller/session-board';
import SignupDialog from '../../components/high-roller/signup-dialog';
import BookingSlip from '../../components/high-roller/booking-slip';

const storageKey = 'summitctf_high_roller_booking';

export default function HighRollerRoom() {
	const [slots, setSlots] = useState<HrSlot[]>([]);
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadError] = useState<string>();

	const [dayIndex, setDayIndex] = useState(0);
	const [selectedSlot, setSelectedSlot] = useState<HrSlot>();
	const [dialogOpen, setDialogOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	const [formError, setFormError] = useState<string>();

	const [booking, setBooking] = useState<HrBooking>();
	const [lookupCode, setLookupCode] = useState('');
	const [lookupEmail, setLookupEmail] = useState('');
	const [lookupMessage, setLookupMessage] = useState<string>();
	const [lookingUp, setLookingUp] = useState(false);

	const refresh = useCallback(async () => {
		const result = await listSlots();

		if (result.ok && result.data) {
			setSlots(result.data);
			setLoadError(undefined);
		} else {
			setLoadError(result.error ?? 'Could not load the session list.');
		}

		setLoading(false);
	}, []);

	useEffect(() => {
		void refresh();

		try {
			const stored = window.localStorage.getItem(storageKey);
			if (stored) {
				setBooking(JSON.parse(stored) as HrBooking);
			}
		} catch {
			// Nothing stored, nothing to restore
		}
	}, [refresh]);

	const days = highRollerRoom.days;
	const activeDay = days[dayIndex];
	const daySlots = useMemo(
		() => slots.filter(slot => slot.day === activeDay.date),
		[slots, activeDay],
	);

	const persist = (value: HrBooking | undefined) => {
		setBooking(value);

		try {
			if (value) {
				window.localStorage.setItem(storageKey, JSON.stringify(value));
			} else {
				window.localStorage.removeItem(storageKey);
			}
		} catch {
			// Storage is a convenience, not a requirement
		}
	};

	const handleClaim = (slot: HrSlot) => {
		setSelectedSlot(slot);
		setFormError(undefined);
		setDialogOpen(true);
	};

	const handleBook = async (input: BookSeatInput) => {
		setBusy(true);
		setFormError(undefined);

		const result = await bookSeat(input);
		setBusy(false);

		if (!result.ok || !result.data) {
			setFormError(result.error ?? 'Could not claim that seat.');

			return;
		}

		persist(result.data);
		setDialogOpen(false);
		await refresh();
	};

	const handleCancel = async () => {
		if (!booking) {
			return;
		}

		setBusy(true);
		const result = await cancelBooking(booking.confirmationCode, booking.contactEmail);
		setBusy(false);

		if (!result.ok) {
			setLookupMessage(result.error ?? 'Could not cancel that seat.');

			return;
		}

		persist(undefined);
		await refresh();
	};

	const handleLookup = async () => {
		setLookingUp(true);
		setLookupMessage(undefined);

		const result = await lookupBooking(lookupCode, lookupEmail);
		setLookingUp(false);

		if (!result.ok) {
			setLookupMessage(result.error ?? 'Lookup failed.');

			return;
		}

		if (!result.data) {
			setLookupMessage('No seat matches that code and email.');

			return;
		}

		persist(result.data);
		setLookupMessage(undefined);
	};

	const activeDayPretty = activeDay.pretty;

	return (
		<Box sx={{maxWidth: 1100, mx: 'auto', px: {xs: 2, md: 3}, py: 4}}>
			<Head>
				<title>{`The High Roller Room — ${siteTitle}`}</title>
				<meta
					name='description'
					content='Claim a 45 minute seat in the High Roller Room at SummitCTF 2027. No AI, no internet, just you and a Linux box.'
				/>
			</Head>

			<Stack spacing={5}>
				<Box textAlign='center' className='deal'>
					<Typography className='suits' variant='h5' sx={{mb: 1}}>
						♠ ♥ ♣ ♦
					</Typography>
					<Typography variant='h3' className='gold-text' sx={{textShadow: '0 0 40px rgba(212,175,55,0.25)'}}>
						THE HIGH ROLLER ROOM
					</Typography>
					<Typography variant='h6' className='mono gold-glow' sx={{mt: 1, color: gold.bright}}>
						{highRollerRoom.tagline}
					</Typography>
					<Typography variant='body2' sx={{mt: 2, color: 'text.secondary', maxWidth: 720, mx: 'auto', lineHeight: 1.7}}>
						{highRollerRoom.blurb}
					</Typography>
					<Typography variant='body2' sx={{mt: 1.5, color: 'text.secondary'}}>
						Sessions run while the CTF is live: <strong>Saturday, March 20</strong> and <strong>Sunday, March 21, 2027</strong>.
					</Typography>
					<Box sx={{mt: 2, display: 'flex', gap: 1.5, justifyContent: 'center', flexWrap: 'wrap'}}>
						<Link passHref href='/'>
							<Button variant='text' size='small'>
								← BACK TO SUMMITCTF
							</Button>
						</Link>
						<Link passHref href='/high-roller/door/'>
							<Button variant='text' size='small'>
								DOOR SHEET (PRINT)
							</Button>
						</Link>
					</Box>
				</Box>

				{mockMode && (
					<Alert severity='info' sx={{fontFamily: 'monospace', fontSize: '0.8rem'}}>
						Demo mode — bookings are stored in this browser only. Set NEXT_PUBLIC_HRR_MOCK=false and apply the Supabase migration for the real thing.
					</Alert>
				)}

				{booking && (
					<BookingSlip
						booking={booking}
						prettyDay={activeDayPretty}
						isCancelling={busy}
						onCancel={() => {
							void handleCancel();
						}}
					/>
				)}

				<Box>
					<Typography variant='h5' className='gold-text' sx={{mb: 2}}>
						&gt; Claim a seat
					</Typography>
					<Typography variant='body2' sx={{color: 'text.secondary', mb: 2, maxWidth: 720}}>
						Pick a session and we will deal you a table. Each table gets one crew, one Linux box, and 45 minutes.
						Sessions run first-come, first-served: if your crew is not at the door when called, the seat passes to the next crew in line.
					</Typography>

					<Tabs
						value={dayIndex}
						sx={{mb: 2}}
						onChange={(_event, value: number) => {
							setDayIndex(value);
						}}
					>
						{days.map(day => (
							<Tab
								key={day.id}
								label={`${day.label.toUpperCase()} · ${day.weekday.toUpperCase()} ${day.pretty.split(', ')[1]}`}
							/>
						))}
					</Tabs>

					{loading && (
						<Box sx={{display: 'flex', justifyContent: 'center', py: 6}}>
							<CircularProgress sx={{color: gold.base}}/>
						</Box>
					)}

					{!loading && loadError && (
						<Alert severity='error' sx={{fontFamily: 'monospace', fontSize: '0.8rem'}}>
							{loadError}
						</Alert>
					)}

					{!loading && !loadError && (
						<SessionBoard slots={daySlots} busySlotId={busy ? selectedSlot?.id : undefined} onClaim={handleClaim}/>
					)}
				</Box>

				<Divider/>

				<Box>
					<Typography variant='h5' className='gold-text' sx={{mb: 2}}>
						&gt; Find your seat
					</Typography>
					<Paper sx={{p: 2.5, maxWidth: 640}}>
						<Stack spacing={2}>
							<Typography variant='body2' sx={{color: 'text.secondary'}}>
								Lost your code? Enter the confirmation code and the email you used and we will pull your seat back up.
							</Typography>
							<Box sx={{display: 'flex', gap: 1.5, flexWrap: 'wrap'}}>
								<TextField
									label='Confirmation code'
									value={lookupCode}
									size='small'
									sx={{flex: '1 1 180px'}}
									onChange={event => {
										setLookupCode(event.target.value.toUpperCase());
									}}
								/>
								<TextField
									label='Contact email'
									value={lookupEmail}
									size='small'
									sx={{flex: '2 1 240px'}}
									onChange={event => {
										setLookupEmail(event.target.value);
									}}
								/>
								<Button
									variant='outlined' disabled={lookingUp || !lookupCode || !lookupEmail} onClick={() => {
										void handleLookup();
									}}
								>
									{lookingUp ? 'LOOKING…' : 'LOOK UP'}
								</Button>
							</Box>
							{lookupMessage && (
								<Alert severity='warning' sx={{fontFamily: 'monospace', fontSize: '0.8rem'}}>
									{lookupMessage}
								</Alert>
							)}
						</Stack>
					</Paper>
				</Box>

				<Box>
					<Typography variant='h5' className='gold-text' sx={{mb: 2}}>
						&gt; Rules of the house
					</Typography>
					<RulesPanel/>
				</Box>

				<Divider/>

				<Box textAlign='center'>
					<Typography variant='body2' sx={{color: 'text.secondary'}}>
						Questions about the room? Ask in the{' '}
						<MuiLink href='https://discord.gg/zW9fjpsN7X' target='_blank' rel='noreferrer'>
							Discord server
						</MuiLink>
						{' or find a CyberVT officer in the atrium. The house has the final word.'}
					</Typography>
				</Box>
			</Stack>

			<SignupDialog
				isOpen={dialogOpen}
				slot={selectedSlot}
				isBusy={busy}
				error={formError}
				onClose={() => {
					setDialogOpen(false);
					setFormError(undefined);
				}}
				onSubmit={input => {
					void handleBook(input);
				}}
			/>
		</Box>
	);
}
