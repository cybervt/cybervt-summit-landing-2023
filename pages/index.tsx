import {
	Accordion,
	AccordionDetails,
	AccordionSummary,
	Box,
	Button,
	Divider,
	Grid,
	Link as MuiLink,
	Paper,
	Stack,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import React from 'react';
import Link from 'next/link';
import Head from 'next/head';
import Typewriter from 'typewriter-effect';
import Image, {StaticImageData} from 'next/image';
import {gold, highRollerRoom, siteTitle} from '../src/config';
import comptiaImg from '../public/img/Comptia-logo.svg.png';
import smcciImg from '../public/img/smcci.png';
import hiiImg from '../public/img/hii.svg';
import triplePointImg from '../public/img/triplepointsecurity.png';
import percivalImg from '../public/img/percival-logo-new-no-bg.png';
import cciImg from '../public/img/CCI.png';
import eccouncilImg from '../public/img/EC-Council.jpg';
import vacrImg from '../public/img/vacr.svg';

const scheduleData = [
	{
		date: 'Day 1 — Saturday, March 20, 2027',
		events: [
			{time: '8:00am', activity: 'D&DS Building opens; staff setup', details: ''},
			{time: '8:30am', activity: 'Competitor & sponsor check-in / setup', details: ''},
			{time: '9:00am', activity: 'Breakfast, presented by TBD', details: '9:00–9:45am'},
			{time: '9:30am', activity: 'Competition overview, Main Atrium', details: '9:30–10:00am'},
			{time: '10:00am', activity: 'Keynote talk: Sriram Agaram / Sean Pierce', details: '10:00–10:15am'},
			{time: '10:30am', activity: 'CTF starts: SummitCTF Day 1 opens', details: 'Poker opens in the atrium'},
			{time: '1:00pm', activity: 'CTF pauses · Lunch, presented by TBD', details: 'Workshop #1 1:15–2:00pm · Poker closed for lunch'},
			{time: '2:00pm', activity: 'Sponsor tables open in the atrium', details: 'Workshop #2 2:00–2:45pm'},
			{time: '2:50pm', activity: 'CTF reopens', details: ''},
			{time: '5:30pm', activity: 'Dinner, TBD; explore Blacksburg', details: '5:30–7:00pm · CTF keeps running'},
			{time: '8:00pm', activity: 'SummitCTF Day 1 closes; Day 1 recap, Main Atrium', details: '8:00–8:30pm'},
			{time: '10:00pm', activity: 'D&DS Building closes', details: ''},
		],
	},
	{
		date: 'Day 2 — Sunday, March 21, 2027',
		events: [
			{time: '8:00am', activity: 'D&DS Building opens; staff setup begins', details: ''},
			{time: '8:30am', activity: 'Breakfast, presented by TBD', details: '8:30–9:15am'},
			{time: '9:00am', activity: 'Keynote talk: Miles Zoellner', details: '9:00–9:30am'},
			{time: '9:30am', activity: 'Summit Network opens', details: 'Live attack on the casino network'},
			{time: '11:15am', activity: 'Workshop #1, D&DS 132', details: '11:15am–12:00pm'},
			{time: '12:00pm', activity: 'Lunch, presented by TBD', details: 'Workshop #2 12:15–1:00pm'},
			{time: '3:00pm', activity: 'CTF closes; Summit Network closes', details: ''},
			{time: '3:15pm', activity: 'Sponsor networking hour', details: ''},
			{time: '4:00pm', activity: 'Awards ceremony; winners announced', details: '4:00–4:30pm'},
			{time: '5:00pm', activity: 'Staff / sponsor competition cleanup', details: ''},
			{time: '6:00pm', activity: 'Doors close', details: ''},
		],
	},
];

const tracks = [
	{
		name: 'Jeopardy CTF',
		icon: '♠',
		when: 'Opens Sat 10:30am · runs overnight · closes Sun 3:00pm',
		what:
			'Category-based challenges — reverse engineering, forensics, OSINT, cryptography, web, hardware, coding, and binary exploitation — every one framed around Summit Casino’s exposed systems.',
	},
	{
		name: 'Summit Network',
		icon: '♥',
		when: 'Opens Sun 9:30am · closes Sun 3:00pm',
		what:
			'A live, in-person attack on the casino network: slot floor, cashier systems, surveillance, all the way to the Vault. The casino’s IT group defends it in real time and locks out the crews it catches.',
	},
	{
		name: 'High Roller Room',
		icon: '♣',
		when: '45-minute sessions while the CTF is live',
		what:
			'A sealed room with exclusive challenges, solved with no AI and no internet. Some challenges can only be reached from inside the room.',
		href: '/high-roller/',
	},
];

const sponsors: Array<{name: string; tier: string; description: string; img: StaticImageData}> = [
	{
		name: 'DoD Senior Military College Cyber Institute (SMCCI)',
		tier: 'Diamond',
		description:
			'The Department of Defense Senior Military College Cyber Institute (SMCCI) aims to inspire and mentor undergraduate students interested in pursuing cyber-related careers with the Department of Defense (DoD) either as civilians or uniformed service members.',
		img: smcciImg,
	},
	{
		name: 'Triple Point Security',
		tier: 'Diamond',
		description:
			'Triple Point Security is a cybersecurity company based in Leesburg, VA. They provide a variety of services to help clients protect their data and systems from cyber threats.',
		img: triplePointImg,
	},
	{
		name: 'HII MT',
		tier: 'Gold',
		description:
			'HII is a global engineering and defense technologies provider, and recognized worldwide as America’s largest shipbuilder.',
		img: hiiImg as StaticImageData,
	},
	{
		name: 'Percival Engineering',
		tier: 'Gold',
		description:
			'Percival Engineering is a people first company focused on cyber, embedded, and critical/operational technology.',
		img: percivalImg,
	},
	{
		name: 'CompTIA',
		tier: 'Gold',
		description:
			'CompTIA helps students, professionals, and career changers unlock their full potential by providing the tools to succeed as they begin or progress in a career in technology.',
		img: comptiaImg,
	},
	{
		name: 'Commonwealth Cyber Initiative Southwest Virginia',
		tier: 'Silver',
		description:
			'CCI SWVA is one of the four regional nodes of the Commonwealth Cyber Initiative (CCI), which was founded in 2019 to establish Virginia as a global center of excellence at the intersection of cybersecurity, autonomy, and intelligence.',
		img: cciImg,
	},
	{
		name: 'EC-Council',
		tier: 'Silver',
		description:
			'EC-Council offers globally recognized certifications to help you advance your career in today’s cyber landscape.',
		img: eccouncilImg,
	},
	{
		name: 'Virginia Cyber Range',
		tier: 'Bronze',
		description:
			'The Virginia Cyber Range is a Commonwealth of Virginia initiative with a mission to enhance cybersecurity education for students in the Commonwealth’s public high schools, colleges, and universities.',
		img: vacrImg as StaticImageData,
	},
];

const faqQuestions = [
	{
		title: '$ ./when',
		description:
			'Saturday and Sunday, March 20–21, 2027. The building opens Saturday at 8:00am. The CTF opens at 10:30am Saturday and closes at 3:00pm Sunday, with the awards ceremony at 4:00pm.',
	},
	{
		title: '$ ./where',
		description:
			'Data & Decision Sciences Building at Virginia Tech — the main atrium, the presentation stage, and the classrooms next to the atrium.',
	},
	{
		title: '$ ./format',
		description:
			'Three tracks running at once: the Jeopardy-style CTF, Summit Network (a live attack on the casino’s defended network), and the High Roller Room — 45-minute sessions with no AI and no internet.',
	},
	{
		title: '$ ./high-roller-room',
		description:
			'A sealed, monitored room set up by CyberVT staff. One crew, one Linux box, 45 minutes. No personal devices, no AI, no internet — some challenges can only be reached from inside the room. Sign up for a session at /high-roller/.',
	},
	{
		title: '$ ./team-size',
		description:
			'Crews are limited to four people. Multiple crews from the same university can compete. In the High Roller Room, each crew gets one table and one machine, and can send as many or as few teammates as it likes.',
	},
	{
		title: '$ ./who',
		description:
			'200–300 participants are expected — VT Cybersecurity Club members and students from other universities, from beginner to advanced backgrounds.',
	},
	{
		title: '$ ./sponsors',
		description:
			'Sponsors get a keynote, workshop, challenge hosting, a table in the atrium, and more. Breakfast, lunch, dinner, shirts, and lanyards are all open for underwriting. Reach out to cyberclub@vt.edu for the packet.',
	},
	{
		title: '$ ./contact',
		description:
			'Sponsorship and general questions: cyberclub@vt.edu. You can also find us on Discord or in the atrium during the event.',
	},
];

export default function Index() {
	return (
		<div>
			<Head>
				<title>{siteTitle}</title>
				<meta
					name='description'
					content='SummitCTF 2027: Hack the Casino. Virginia Tech’s flagship cybersecurity competition, March 20–21, 2027.'
				/>
			</Head>

			<Box
				width='100%'
				height='100%'
				maxWidth='lg'
				p={{xs: 2, md: 6}}
				flexGrow={1}
				sx={{margin: '0 auto'}}
			>
				<Stack spacing={7}>
					{/* ── hero ─────────────────────────────────────────── */}
					<Box textAlign='center' className='deal'>
						<Typography className='suits' variant='h4' sx={{mb: 1}}>
							♠ ♥ ♣ ♦
						</Typography>
						<Typography variant='h2' className='gold-text' sx={{fontSize: {xs: '2.2rem', md: '3.6rem'}}}>
							SUMMITCTF 2027
						</Typography>
						<Typography
							variant='h4'
							className='mono'
							style={{overflowWrap: 'break-word', color: gold.bright}}
						>
							<Typewriter
								onInit={typewriter => {
									typewriter.typeString('HACK THE CASINO')
										.pauseFor(4 * 1000 * 60)
										.deleteAll()
										/* Good on you for reading the source code, challenger. */
										.typeString('The house always wins. Unless you are the one holding the leaked schematics.')
										.start();
								}}
							/>
							<span className='blink'>&gt;_</span>
						</Typography>
						<Typography variant='body1' sx={{mt: 2, color: 'text.secondary', letterSpacing: '0.08em'}}>
							MARCH 20–21, 2027 · DATA &amp; DECISION SCIENCES BUILDING · VIRGINIA TECH
						</Typography>
						<Stack direction={{xs: 'column', sm: 'row'}} spacing={1.5} sx={{mt: 3, justifyContent: 'center'}}>
							<Link passHref href='/high-roller/'>
								<Button variant='contained' size='large'>
									CLAIM A SEAT IN THE HIGH ROLLER ROOM
								</Button>
							</Link>
							<Link passHref href='#schedule'>
								<Button variant='outlined' size='large'>
									SEE THE SCHEDULE
								</Button>
							</Link>
						</Stack>
					</Box>

					{/* ── scenario ─────────────────────────────────────── */}
					<Stack spacing={2}>
						<Typography variant='h4' className='gold-text'>
							&gt; Summit Casino &amp; Bar
						</Typography>
						<Divider variant='inset'/>
						<Paper className='house-frame' sx={{p: {xs: 2.5, md: 4}}}>
							<Stack spacing={2}>
								<Typography variant='body1' sx={{lineHeight: 1.8}}>
									Summit Casino opened its doors to the town of Summit with promises of jobs, tourism, and a
									“smart casino” experience: every slot machine, kiosk, and loyalty card wired into one glittering
									network. What the town wasn’t told: Summit Casino is a front. Behind the neon, ownership has been
									operating rigged tables, skimming loyalty program funds from its most vulnerable regulars, and
									laundering money through the casino’s books to buy off the officials who fast-tracked its license.
								</Typography>
								<Typography variant='body1' sx={{lineHeight: 1.8}}>
									An insider, known only as <strong>The Dealer</strong>, has had enough. Days before a scheduled
									compliance audit that ownership plans to bury, The Dealer leaked partial network schematics,
									staff credentials, and a location for the casino’s offshore-bound “Vault” ledger to the
									underground. The message was simple: whoever can get in, take what the casino owes, and get out
									with the biggest cut keeps it.
								</Typography>
								<Typography variant='body1' sx={{lineHeight: 1.8}}>
									Word spread fast. The casino isn’t the only problem: half a dozen other crews got the same leak,
									and they’re not interested in sharing.
								</Typography>
								<Box sx={{border: '1px solid rgba(212,175,55,0.4)', p: 2, backgroundColor: 'rgba(212,175,55,0.05)'}}>
									<Typography variant='body2' className='mono' sx={{color: gold.bright}}>
										LEAK BRIEF · SOURCE: “THE DEALER,” A SUMMIT CASINO INSIDER
									</Typography>
									<Typography variant='body2' className='mono' sx={{color: 'text.secondary', mt: 0.5}}>
										RIGGED GAMES · LOYALTY SKIMMING · LAUNDERING · LOCATION: SUMMIT, VIRGINIA
									</Typography>
								</Box>
								<Typography variant='caption' sx={{color: 'text.secondary'}}>
									For educational purposes only — 2027 SummitCTF scenario.
								</Typography>
							</Stack>
						</Paper>
					</Stack>

					{/* ── three tracks ─────────────────────────────────── */}
					<Stack spacing={2}>
						<Typography variant='h4' className='gold-text'>
							&gt; Three tracks, one weekend
						</Typography>
						<Divider variant='inset'/>
						<Grid container spacing={2}>
							{tracks.map(track => (
								<Grid key={track.name} item xs={12} md={4}>
									<Paper className='house-frame' sx={{p: 3, height: '100%'}}>
										<Typography variant='h3' className='gold-text' sx={{mb: 1}}>
											{track.icon}
										</Typography>
										<Typography variant='h5' sx={{mb: 1}}>
											{track.name}
										</Typography>
										<Typography variant='caption' sx={{color: gold.base, letterSpacing: '0.1em'}}>
											{track.when}
										</Typography>
										<Typography variant='body2' sx={{color: 'text.secondary', mt: 1.5, lineHeight: 1.7}}>
											{track.what}
										</Typography>
										{track.href && (
											<Link passHref href={track.href}>
												<Button variant='outlined' size='small' sx={{mt: 2}}>
													RESERVE A SESSION
												</Button>
											</Link>
										)}
									</Paper>
								</Grid>
							))}
						</Grid>
					</Stack>

					{/* ── high roller room ─────────────────────────────── */}
					<Stack spacing={2}>
						<Box textAlign='center'>
							<Typography className='suits' variant='h5'>
								♠ ♥ ♣ ♦
							</Typography>
							<Typography variant='h3' className='gold-text'>
								THE HIGH ROLLER ROOM
							</Typography>
							<Typography variant='h6' className='mono' sx={{color: gold.bright, mt: 1}}>
								{highRollerRoom.tagline}
							</Typography>
						</Box>
						<Divider variant='inset'/>
						<Paper className='house-frame' sx={{p: {xs: 2.5, md: 4}}}>
							<Stack spacing={2.5}>
								<Typography variant='body1' sx={{lineHeight: 1.8, color: 'text.secondary'}}>
									{highRollerRoom.blurb} Teams take a seat at a table, get a clean Linux box, and get 45 minutes
									to work. Pen and paper are provided; everything else is in your head.
								</Typography>
								<Box sx={{border: '1px solid rgba(212,175,55,0.45)', p: 2, backgroundColor: 'rgba(212,175,55,0.06)'}}>
									<Typography variant='body2' sx={{fontWeight: 700, color: gold.bright}}>
										[!] {highRollerRoom.warning}
									</Typography>
								</Box>
								<Grid container spacing={2}>
									{highRollerRoom.rules.map(rule => (
										<Grid key={rule.title} item xs={12} md={6}>
											<Typography variant='h6' sx={{mb: 1, color: gold.base}}>
												{'>'} {rule.title}
											</Typography>
											{rule.points.slice(0, 2).map(point => (
												<Typography key={point} variant='body2' sx={{color: 'text.secondary', mb: 0.75, lineHeight: 1.6}}>
													• {point}
												</Typography>
											))}
										</Grid>
									))}
								</Grid>
								<Box textAlign='center'>
									<Link passHref href='/high-roller/'>
										<Button variant='contained' size='large'>
											CLAIM A SEAT
										</Button>
									</Link>
								</Box>
							</Stack>
						</Paper>
					</Stack>

					{/* ── schedule ─────────────────────────────────────── */}
					<Stack spacing={2} id='schedule'>
						<Typography variant='h4' className='gold-text'>
							&gt; The weekend
						</Typography>
						<Divider variant='inset'/>
						<TableContainer component={Paper} className='table-shell'>
							<Table>
								{scheduleData.map(day => (
									<React.Fragment key={day.date}>
										<TableHead>
											<TableRow>
												<TableCell colSpan={3} sx={{color: gold.bright}}>
													{day.date}
												</TableCell>
											</TableRow>
											<TableRow>
												<TableCell>Time</TableCell>
												<TableCell>Activity</TableCell>
												<TableCell>Details</TableCell>
											</TableRow>
										</TableHead>
										<TableBody>
											{day.events.map(event => (
												<TableRow key={`${event.time}-${event.activity}`}>
													<TableCell sx={{whiteSpace: 'nowrap', color: gold.base}}>{event.time}</TableCell>
													<TableCell>{event.activity}</TableCell>
													<TableCell sx={{color: 'text.secondary'}}>{event.details}</TableCell>
												</TableRow>
											))}
										</TableBody>
									</React.Fragment>
								))}
							</Table>
						</TableContainer>
						<Typography variant='caption' sx={{color: 'text.secondary'}}>
							Agenda is tentative. Sponsor window: the CTF pauses Saturday 1:00–2:50pm so competitors can visit
							sponsor tables and workshops.
						</Typography>
					</Stack>

					{/* ── faq ──────────────────────────────────────────── */}
					<Stack spacing={2}>
						<Typography variant='h4' className='gold-text'>
							&gt; Frequently asked questions
						</Typography>
						<Divider variant='inset'/>
						<Box>
							<Accordion>
								<AccordionSummary expandIcon={<ExpandMoreIcon/>} aria-controls='panel1a-content' id='panel1a-header'>
									<Typography>General information</Typography>
								</AccordionSummary>
								<AccordionDetails>
									SummitCTF is an annual Capture the Flag (CTF) competition hosted by the Cybersecurity Club at
									Virginia Tech (CyberVT). This year the competition theme is <strong>Hack the Casino</strong>. The
									weekend runs three tracks at once: the Jeopardy-style CTF, Summit Network (a live attack on the
									defended casino network), and the High Roller Room.
								</AccordionDetails>
								<AccordionDetails>
									SummitCTF is Virginia Tech’s flagship cybersecurity competition. Expect 200–300 participants from
									VT and from other universities, across every major and every skill level.
								</AccordionDetails>
								<AccordionDetails>
									The competition runs Saturday and Sunday, March 20–21, 2027, in the Data &amp; Decision Sciences
									Building on the Virginia Tech campus.
								</AccordionDetails>
							</Accordion>

							<Accordion>
								<AccordionSummary expandIcon={<ExpandMoreIcon/>} aria-controls='panel2a-content' id='panel2a-header'>
									<Typography>Details for the event</Typography>
								</AccordionSummary>
								<AccordionDetails>
									{faqQuestions.map(it => (
										<div key={it.title}>
											<Typography mb={1} variant='h6' className='mono' sx={{color: gold.bright}}>
												{it.title}
											</Typography>
											<Typography mb={2} component='div' variant='body2' sx={{color: 'text.secondary', lineHeight: 1.7}}>
												{it.description}
											</Typography>
										</div>
									))}
								</AccordionDetails>
							</Accordion>

							<Accordion>
								<AccordionSummary expandIcon={<ExpandMoreIcon/>} aria-controls='panel3a-content' id='panel3a-header'>
									<Typography>Challenge categories</Typography>
								</AccordionSummary>
								<AccordionDetails>
									<Box sx={{display: 'flex', gap: 1, flexWrap: 'wrap'}}>
										{[
											'Reverse Engineering',
											'Forensics',
											'OSINT',
											'Cryptography',
											'Web',
											'Hardware',
											'Coding',
											'Binary Exploitation',
										].map(category => (
											<Typography
												key={category}
												variant='body2'
												sx={{
													border: '1px solid rgba(212,175,55,0.35)',
													padding: '4px 12px',
													color: gold.bright,
													letterSpacing: '0.08em',
												}}
											>
												{category}
											</Typography>
										))}
									</Box>
								</AccordionDetails>
							</Accordion>
						</Box>
					</Stack>

					{/* ── registration ─────────────────────────────────── */}
					<Stack spacing={2}>
						<Typography variant='h4' className='gold-text'>
							&gt; Get in the game
						</Typography>
						<Divider variant='inset'/>
						<Stack direction={{xs: 'column', sm: 'row'}} spacing={1.5}>
							<Button variant='outlined' href='mailto:cyberclub@vt.edu?subject=SummitCTF%202027%20Registration'>
								REGISTRATION OPENS SOON — EMAIL US
							</Button>
							<Button variant='outlined' target='_blank' rel='noreferrer' href='https://discord.gg/zW9fjpsN7X'>
								JOIN THE DISCORD SERVER
							</Button>
							<Link passHref href='/high-roller/'>
								<Button variant='outlined'>
									HIGH ROLLER ROOM SIGN-UP
								</Button>
							</Link>
						</Stack>
					</Stack>

					{/* ── sponsors ─────────────────────────────────────── */}
					<Stack spacing={2}>
						<Typography variant='h4' className='gold-text'>
							&gt; Sponsors
						</Typography>
						<Divider variant='inset'/>
						<Grid container spacing={2}>
							{sponsors.map(sponsor => (
								<Grid key={sponsor.name} item xs={12} sm={6} md={4}>
									<Paper className='house-frame' sx={{p: 3, height: '100%'}}>
										<Stack spacing={1.5} alignItems='center' sx={{height: '100%'}}>
											<Box display='flex' justifyContent='center' alignItems='center' width='100%' sx={{minHeight: 90}}>
												<Image src={sponsor.img} alt={sponsor.name} width='180px' height='90px' objectFit='contain'/>
											</Box>
											<Typography variant='h6' textAlign='center'>
												{sponsor.name}
											</Typography>
											<Typography variant='caption' sx={{color: gold.base, letterSpacing: '0.12em'}}>
												{sponsor.tier} level sponsor
											</Typography>
											<Typography variant='body2' textAlign='center' sx={{color: 'text.secondary', lineHeight: 1.7}}>
												{sponsor.description}
											</Typography>
										</Stack>
									</Paper>
								</Grid>
							))}
						</Grid>
					</Stack>

					<Stack spacing={1} alignItems='center' sx={{pb: 4}}>
						<Divider variant='inset' sx={{width: '100%'}}/>
						<Typography variant='body2' className='mono' sx={{color: gold.base, letterSpacing: '0.2em'}}>
							♠ ♥ ♣ ♦
						</Typography>
						<Typography variant='caption' sx={{color: 'text.secondary', textAlign: 'center', maxWidth: 640}}>
							SummitCTF 2027: Hack the Casino — hosted by the Cybersecurity Club at Virginia Tech. Questions?{' '}
							<MuiLink href='mailto:cyberclub@vt.edu' sx={{color: gold.bright}}>
								cyberclub@vt.edu
							</MuiLink>
						</Typography>
					</Stack>
				</Stack>
			</Box>
		</div>
	);
}
