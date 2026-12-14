import React from 'react';
import {Alert, Box, Grid, Paper, Stack, Typography} from '@mui/material';
import {gold, highRollerRoom} from '../../src/config';

/** "Rules of the house" — the walls of the High Roller Room. */
export default function RulesPanel() {
	return (
		<Stack spacing={2}>
			<Alert
				severity='warning'
				sx={{
					backgroundColor: 'rgba(212,175,55,0.08)',
					color: gold.bright,
					border: '1px solid rgba(212,175,55,0.45)',
					fontFamily: '"JetBrains Mono", monospace',
					'& .MuiAlert-icon': {color: gold.base},
				}}
			>
				<Typography variant='body2' sx={{fontWeight: 700, letterSpacing: '0.06em'}}>
					[!] {highRollerRoom.warning}
				</Typography>
			</Alert>

			<Grid container spacing={2}>
				{highRollerRoom.rules.map(rule => (
					<Grid key={rule.title} item xs={12} md={6}>
						<Paper className='house-frame' sx={{p: 2.5, height: '100%'}}>
							<Typography variant='h6' className='gold-text' sx={{mb: 1.5}}>
								{'>'} {rule.title}
							</Typography>
							<Box component='ul' sx={{pl: 2.5, m: 0}}>
								{rule.points.map(point => (
									<Box key={point} component='li' sx={{mb: 1}}>
										<Typography variant='body2' sx={{color: 'text.secondary', lineHeight: 1.65}}>
											{point}
										</Typography>
									</Box>
								))}
							</Box>
						</Paper>
					</Grid>
				))}
			</Grid>
		</Stack>
	);
}
