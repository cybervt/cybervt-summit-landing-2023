import React from 'react';
import {Box, Button, Divider, Paper, Stack, Typography} from '@mui/material';
import Head from 'next/head';
import PrintIcon from '@mui/icons-material/Print';
import Link from 'next/link';
import {gold, highRollerRoom, siteTitle} from '../../src/config';

/**
 * The sheet that lives on the door of the High Roller Room.
 * The room has no internet, so this is the version of the rules that matters.
 */
export default function DoorSheet() {
	return (
		<Box sx={{maxWidth: 860, mx: 'auto', px: 2, py: 4}} className='print-sheet'>
			<Head>
				<title>{`Door sheet — ${siteTitle}`}</title>
				<meta name='robots' content='noindex'/>
			</Head>

			<Box className='no-print' sx={{mb: 3, display: 'flex', gap: 1.5, flexWrap: 'wrap'}}>
				<Button
					variant='outlined' startIcon={<PrintIcon/>} onClick={() => {
						window.print();
					}}
				>
					PRINT THIS SHEET
				</Button>
				<Link passHref href='/high-roller/'>
					<Button variant='text'>
						← SIGN-UP PAGE
					</Button>
				</Link>
			</Box>

			<Paper className='house-frame' sx={{p: {xs: 3, md: 5}}}>
				<Stack spacing={3}>
					<Box textAlign='center'>
						<Typography className='suits' variant='h5'>
							♠ ♥ ♣ ♦
						</Typography>
						<Typography variant='h3' className='gold-text' sx={{my: 1}}>
							THE HIGH ROLLER ROOM
						</Typography>
						<Typography variant='body1' sx={{color: gold.bright, letterSpacing: '0.06em'}}>
							RULES OF THE HOUSE · SUMMITCTF 2027
						</Typography>
					</Box>

					<Divider/>

					<Box sx={{border: '1px solid rgba(212,175,55,0.5)', p: 2}}>
						<Typography variant='body1' sx={{fontWeight: 700, color: gold.bright}}>
							[!] {highRollerRoom.warning}
						</Typography>
					</Box>

					<Box>
						<Typography variant='h5' sx={{mb: 1.5}}>
							Taking a seat
						</Typography>
						{highRollerRoom.rules[0].points.map(point => (
							<Typography key={point} variant='body2' sx={{mb: 1, lineHeight: 1.6}}>
								• {point}
							</Typography>
						))}
					</Box>

					<Box>
						<Typography variant='h5' sx={{mb: 1.5}}>
							Your machine
						</Typography>
						{highRollerRoom.rules[1].points.map(point => (
							<Typography key={point} variant='body2' sx={{mb: 1, lineHeight: 1.6}}>
								• {point}
							</Typography>
						))}
					</Box>

					<Box>
						<Typography variant='h5' sx={{mb: 1.5}}>
							Time at the table
						</Typography>
						{highRollerRoom.rules[2].points.map(point => (
							<Typography key={point} variant='body2' sx={{mb: 1, lineHeight: 1.6}}>
								• {point}
							</Typography>
						))}
					</Box>

					<Box>
						<Typography variant='h5' sx={{mb: 1.5}}>
							What happens at the table
						</Typography>
						{highRollerRoom.rules[3].points.map(point => (
							<Typography key={point} variant='body2' sx={{mb: 1, lineHeight: 1.6}}>
								• {point}
							</Typography>
						))}
					</Box>

					<Divider/>

					<Box>
						<Typography variant='h5' sx={{mb: 1}}>
							At the door
						</Typography>
						<Typography variant='body2' sx={{mb: 0.5}}>
							• Check in with a CyberVT officer and give them your confirmation code.
						</Typography>
						<Typography variant='body2' sx={{mb: 0.5}}>
							• Leave your devices at the door — phones, laptops, tablets, smartwatches, earbuds, headphones, USB drives.
						</Typography>
						<Typography variant='body2' sx={{mb: 0.5}}>
							• You get one table, one Linux box, and 45 minutes. The clock starts when you sit down.
						</Typography>
						<Typography variant='body2' sx={{mb: 0.5}}>
							• Talk to your teammates inside and outside the room freely. The challenges cannot leave the room.
						</Typography>
						<Typography variant='body2'>
							• Not at the door when called? The seat passes to the next crew in line.
						</Typography>
					</Box>

					<Box textAlign='center' sx={{pt: 1}}>
						<Typography variant='body2' sx={{color: 'text.secondary'}}>
							The house has the final word. CyberVT staff decisions are final.
						</Typography>
						<Typography variant='caption' sx={{color: 'text.secondary'}}>
							cyberclub@vt.edu · cybervt.org
						</Typography>
					</Box>
				</Stack>
			</Paper>
		</Box>
	);
}
