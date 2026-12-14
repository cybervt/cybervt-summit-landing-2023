import React from 'react';
import {Box, Button, Chip, Paper, Stack, Tooltip, Typography} from '@mui/material';
import {gold} from '../../src/config';
import {HrSlot} from '../../src/lib/hrr/types';
import {endOfSession, formatClock} from '../../src/lib/hrr/time';

type Props = {
	slots: HrSlot[];
	onClaim: (slot: HrSlot) => void;
	busySlotId?: string;
};

/** What the claim button says for this session. */
function claimLabel(closed: boolean, free: number, busy: boolean): string {
	if (busy) {
		return 'DEALING…';
	}

	if (closed) {
		return 'SESSION CLOSED';
	}

	if (free <= 0) {
		return 'SESSION FULL';
	}

	return 'CLAIM A SEAT';
}

/** The session board: every table, every seat. */
export default function SessionBoard({slots, onClaim, busySlotId}: Props) {
	if (slots.length === 0) {
		return (
			<Paper sx={{p: 3, textAlign: 'center'}}>
				<Typography variant='body2' sx={{color: 'text.secondary'}}>
					No sessions are scheduled for this day yet.
				</Typography>
			</Paper>
		);
	}

	return (
		<Stack spacing={1.5}>
			{slots.map(slot => {
				const taken = new Set(slot.takenTables);
				const free = slot.tablesCount - taken.size;
				const closed = !slot.isOpen;
				const busy = busySlotId === slot.id;

				return (
					<Paper
						key={slot.id}
						className='table-shell rise'
						sx={{
							p: 2,
							display: 'flex',
							flexWrap: 'wrap',
							gap: 2,
							alignItems: 'center',
							justifyContent: 'space-between',
							opacity: closed ? 0.55 : 1,
						}}
					>
						<Box sx={{minWidth: {xs: '100%', sm: '190px'}}}>
							<Typography variant='h6' className='gold-glow' sx={{letterSpacing: '0.08em'}}>
								{formatClock(slot.startTime)} – {endOfSession(slot.startTime, slot.durationMinutes)}
							</Typography>
							<Typography variant='caption' sx={{color: 'text.secondary', letterSpacing: '0.12em'}}>
								{slot.durationMinutes} MINUTE SESSION
							</Typography>
						</Box>

						<Box sx={{display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center'}}>
							{Array.from({length: slot.tablesCount}, (_, index) => index + 1).map(table => (
								<Tooltip key={table} title={taken.has(table) ? 'Table taken' : `Table ${table} is open`}>
									<span className={`seat-chip ${taken.has(table) ? 'seat-chip--taken' : 'seat-chip--open'}`}>
										T{table}
									</span>
								</Tooltip>
							))}
							<Chip
								size='small'
								label={closed ? 'CLOSED' : `${free} OF ${slot.tablesCount} OPEN`}
								sx={{
									fontSize: '0.65rem',
									height: 22,
									color: closed ? '#8a7c4e' : gold.bright,
									border: '1px solid rgba(212,175,55,0.35)',
									backgroundColor: 'rgba(212,175,55,0.06)',
								}}
							/>
						</Box>

						<Button
							variant='outlined'
							size='small'
							disabled={closed || free <= 0 || busy}
							sx={{minWidth: 150}}
							onClick={() => {
								onClaim(slot);
							}}
						>
							{claimLabel(closed, free, busy)}
						</Button>
					</Paper>
				);
			})}
		</Stack>
	);
}
