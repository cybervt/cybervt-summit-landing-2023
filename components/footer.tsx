import React from 'react';
import {Box, Divider, Link as MuiLink, Stack, Typography} from '@mui/material';
import Link from 'next/link';
import {gold} from '../src/config';

export default function Footer() {
	return (
		<Box display='flex' p={3} alignItems='center' justifyContent='center' flexDirection='column'>
			<Divider variant='inset' sx={{width: '100%', mb: 2}}/>
			<Stack spacing={1} alignItems='center'>
				<Typography variant='body2' className='mono' sx={{color: gold.base, letterSpacing: '0.24em'}}>
					♠ ♥ ♣ ♦
				</Typography>
				<Typography variant='body2' className='mono' sx={{color: 'text.secondary', letterSpacing: '0.1em'}}>
					SUMMITCTF 2027: HACK THE CASINO
				</Typography>
				<Typography variant='caption' sx={{color: 'text.secondary'}}>
					Hosted by the Cybersecurity Club at Virginia Tech ·{' '}
					<MuiLink href='mailto:cyberclub@vt.edu' sx={{color: gold.base}}>
						cyberclub@vt.edu
					</MuiLink>{' '}
					·{' '}
					<Link passHref href='/high-roller/'>
						<MuiLink sx={{color: gold.base}}>High Roller Room</MuiLink>
					</Link>
				</Typography>
				<Typography variant='caption' sx={{color: 'text.disabled'}}>
					© CyberVT {new Date().getFullYear()}
				</Typography>
			</Stack>
		</Box>
	);
}
