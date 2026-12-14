/* React imports */
import React from 'react';

/* MUI imports */
import {Box, CssBaseline, Button, Stack} from '@mui/material';
import {ThemeProvider} from '@mui/material/styles';

/* Next imports */
import Link from 'next/link';

/* My imports */
import {globalContext, GlobalVars, cybervtTheme, LayoutProps, maxMobileSize, gold} from '../src/config';
import Footer from './footer';

export default function BaseLayout({children}: LayoutProps) {
	/* Declare states */
	const [windowInnerWidth, setWindowInnerWidth] = React.useState(1024);

	/* Calculate isDesktop using Memo */
	const isDesktop = React.useMemo(() => windowInnerWidth > maxMobileSize, [windowInnerWidth]);

	/* Create Memo for the global context */
	const globalProviderObject = React.useMemo<GlobalVars>(() => ({isDesktop}), [isDesktop]);

	/* When the page is loaded, we can display everything */
	const isLoaded = React.useMemo(
		() => windowInnerWidth > 0,
		[windowInnerWidth],
	);

	/* On component mount, get inner width and set it */
	React.useEffect(() => {
		setWindowInnerWidth(window.innerWidth);
	}, []);

	/* Update window inner width when it changes */
	React.useEffect(() => {
		const resizeWindow = () => {
			setWindowInnerWidth(window.innerWidth);
		};

		window.addEventListener('resize', resizeWindow);

		return () => {
			window.removeEventListener('resize', resizeWindow);
		};
	}, []);

	/* JSX */
	return (
		<ThemeProvider theme={cybervtTheme}>
			<CssBaseline/>
			<globalContext.Provider
				value={globalProviderObject}
			>
				<Box display='flex' flexDirection='column' minHeight='100vh'>
					<Box
						width='100%'
						height='100%'
						maxWidth='lg'
						flexGrow={1}
						sx={{margin: '0 auto'}}
					>
						<Box
							component='nav'
							sx={{
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'space-between',
								gap: 2,
								py: 1.5,
								flexWrap: 'wrap',
							}}
						>
							<Stack direction='row' spacing={1} alignItems='center'>
								<Box component={Link} href='/' sx={{textDecoration: 'none'}}>
									<Box
										className='mono'
										sx={{
											color: gold.bright,
											letterSpacing: '0.2em',
											fontWeight: 700,
											textShadow: '0 0 14px rgba(212,175,55,0.35)',
										}}
									>
										SUMMITCTF 2027
									</Box>
								</Box>
								<Box className='suits' sx={{fontSize: '0.8rem'}}>
									♠♥♣♦
								</Box>
							</Stack>

							<Stack direction='row' spacing={1} alignItems='center'>
								<Link passHref href='/'>
									<Button variant='text' size='small'>
										EVENT
									</Button>
								</Link>
								<Link passHref href='/high-roller/'>
									<Button variant='outlined' size='small'>
										HIGH ROLLER ROOM
									</Button>
								</Link>
							</Stack>
						</Box>

						{children}
					</Box>

					{/* Make a sticky footer that is always at the bottom */}
					<Box sx={{width: '100%'}}>
						<Footer/>
					</Box>
				</Box>
			</globalContext.Provider>
		</ThemeProvider>
	);
}
