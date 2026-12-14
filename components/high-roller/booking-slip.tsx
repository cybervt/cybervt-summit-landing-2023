import React from 'react';
import {Box, Button, Divider, Paper, Stack, Typography} from '@mui/material';
import PrintIcon from '@mui/icons-material/Print';
import EventIcon from '@mui/icons-material/Event';
import {gold, highRollerRoom} from '../../src/config';
import {HrBooking} from '../../src/lib/hrr/types';
import {formatClock, zonedToUtc} from '../../src/lib/hrr/time';

type Props = {
	booking: HrBooking;
	prettyDay: string;
	onCancel: () => void;
	isCancelling: boolean;
};

function icsStamp(date: Date): string {
	return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

/** The slip a crew carries to the door. */
export default function BookingSlip({booking, prettyDay, onCancel, isCancelling}: Props) {
	const start = zonedToUtc(booking.day, booking.startTime);
	const end = new Date(start.getTime() + (booking.durationMinutes * 60 * 1000));

	const downloadCalendar = () => {
		const ics = [
			'BEGIN:VCALENDAR',
			'VERSION:2.0',
			'PRODID:-//CyberVT//SummitCTF High Roller Room//EN',
			'CALSCALE:GREGORIAN',
			'BEGIN:VEVENT',
			`UID:HRR-${booking.confirmationCode}@summitctf`,
			`DTSTAMP:${icsStamp(new Date())}`,
			`DTSTART:${icsStamp(start)}`,
			`DTEND:${icsStamp(end)}`,
			`SUMMARY:SummitCTF 2027 — High Roller Room (Table ${booking.tableNo})`,
			'LOCATION:Data & Decision Sciences Building, Virginia Tech',
			`DESCRIPTION:Confirmation code ${booking.confirmationCode}. Come empty-handed: no laptops, phones, tablets, smartwatches, earbuds, headphones or USB drives. Pen and paper are provided. 45 minutes, no AI, no internet.`,
			'END:VEVENT',
			'END:VCALENDAR',
		].join('\r\n');

		const blob = new Blob([ics], {type: 'text/calendar'});
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = `high-roller-room-${booking.confirmationCode}.ics`;
		document.body.append(link);
		link.click();
		link.remove();
		URL.revokeObjectURL(url);
	};

	return (
		<Paper className='house-frame deal' sx={{p: {xs: 2.5, md: 4}}}>
			<Stack spacing={2.5}>
				<Box>
					<Typography variant='overline' sx={{color: gold.base, letterSpacing: '0.28em'}}>
						SEAT CONFIRMED
					</Typography>
					<Typography variant='h4' className='gold-text' sx={{mt: 0.5}}>
						{prettyDay}
					</Typography>
					<Typography variant='h5' sx={{mt: 0.5}}>
						{formatClock(booking.startTime)} · Table {booking.tableNo} · {booking.durationMinutes} minutes
					</Typography>
				</Box>

				<Divider sx={{borderColor: 'rgba(212,175,55,0.25)'}}/>

				<Box sx={{textAlign: 'center', py: 1}}>
					<Typography variant='body2' sx={{color: 'text.secondary', letterSpacing: '0.2em', mb: 0.5}}>
						CONFIRMATION CODE
					</Typography>
					<Typography
						className='gold-text gold-glow'
						sx={{fontSize: {xs: '2.6rem', md: '3.6rem'}, fontWeight: 700, letterSpacing: '0.22em', lineHeight: 1}}
					>
						{booking.confirmationCode}
					</Typography>
					<Typography variant='caption' sx={{color: 'text.secondary', letterSpacing: '0.1em'}}>
						SHOW THIS AT THE DOOR · {booking.teamName}
					</Typography>
				</Box>

				<Divider sx={{borderColor: 'rgba(212,175,55,0.25)'}}/>

				<Box>
					<Typography variant='h6' sx={{mb: 1}}>
						What to bring
					</Typography>
					{highRollerRoom.bringList.map(item => (
						<Typography key={item} variant='body2' sx={{color: 'text.secondary', mb: 0.5}}>
							• {item}
						</Typography>
					))}
					<Typography variant='body2' sx={{color: 'text.secondary', mt: 1}}>
						• Your crew: {booking.members.join(', ')}
					</Typography>
					<Typography variant='body2' sx={{color: 'text.secondary'}}>
						• Arrive 10 minutes early. If your crew is not at the door when called, the seat passes to the next crew in line.
					</Typography>
				</Box>

				<Stack direction={{xs: 'column', sm: 'row'}} spacing={1.5}>
					<Button variant='outlined' startIcon={<EventIcon/>} onClick={downloadCalendar}>
						ADD TO CALENDAR
					</Button>
					<Button
						variant='outlined' startIcon={<PrintIcon/>} onClick={() => {
							window.print();
						}}
					>
						PRINT THE SLIP
					</Button>
					<Button variant='text' disabled={isCancelling} sx={{color: '#c9736a'}} onClick={onCancel}>
						{isCancelling ? 'CANCELLING…' : 'GIVE UP THE SEAT'}
					</Button>
				</Stack>
			</Stack>
		</Paper>
	);
}
