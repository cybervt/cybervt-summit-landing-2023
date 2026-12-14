/* https://github.com/vercel/next.js/issues/28774 */
// eslint-disable-next-line unicorn/prefer-node-protocol
import process from 'process';
import React from 'react';
import {createTheme, Theme} from '@mui/material';

/** Color mode type */
export type CurrentColorMode = 'light' | 'dark';

/** Global variables type */
export type GlobalVars = {
	isDesktop: boolean;
};

/** The monospace stack used across the site */
export const monoFont = '"JetBrains Mono", "Fira Code", "IBM Plex Mono", "Courier New", ui-monospace, monospace';

/** Gold palette — the house color */
export const gold = {
	bright: '#f7d774',
	base: '#d4af37',
	deep: '#a8801f',
	shadow: '#5c4310',
	ink: '#05060a',
};

/** Create theme */
export const cybervtTheme: Theme = createTheme({
	typography: {
		fontFamily: monoFont,
		h1: {fontWeight: 700, letterSpacing: '0.12em'},
		h2: {fontWeight: 700, letterSpacing: '0.1em'},
		h3: {fontWeight: 700, letterSpacing: '0.08em'},
		h4: {fontWeight: 700, letterSpacing: '0.06em'},
		h5: {fontWeight: 600, letterSpacing: '0.05em'},
		h6: {fontWeight: 600, letterSpacing: '0.04em'},
		subtitle1: {letterSpacing: '0.04em'},
		button: {fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase'},
	},
	components: {
		MuiCssBaseline: {
			styleOverrides: {
				body: {
					backgroundColor: gold.ink,
					backgroundImage:
						'radial-gradient(ellipse at 50% -20%, rgba(212,175,55,0.14), transparent 60%), radial-gradient(ellipse at 10% 110%, rgba(212,175,55,0.06), transparent 55%)',
					backgroundAttachment: 'fixed',
					color: '#e8d9b0',
				},
				'::selection': {
					background: gold.base,
					color: gold.ink,
				},
				'*::-webkit-scrollbar': {width: '10px', height: '10px'},
				'*::-webkit-scrollbar-track': {background: '#08090d'},
				'*::-webkit-scrollbar-thumb': {background: '#3b2f0d', border: '1px solid #574512'},
				'*::-webkit-scrollbar-thumb:hover': {background: gold.deep},
			},
		},
		MuiLink: {
			styleOverrides: {
				root: {
					textDecoration: 'none',
					color: gold.bright,
					transition: 'color 120ms ease, text-shadow 120ms ease',
					'&:hover': {
						color: gold.base,
						textShadow: '0 0 12px rgba(212,175,55,0.65)',
					},
				},
			},
		},
		MuiButton: {
			defaultProps: {disableElevation: true},
			styleOverrides: {
				root: {
					fontFamily: monoFont,
					color: gold.ink,
					backgroundColor: gold.base,
					border: '1px solid ' + gold.bright,
					boxShadow: '0 0 0 rgba(212,175,55,0)',
					transition: 'transform 120ms ease, box-shadow 160ms ease, background-color 160ms ease',
					'&:hover': {
						backgroundColor: gold.bright,
						boxShadow: '0 0 18px rgba(212,175,55,0.45)',
						transform: 'translateY(-1px)',
					},
					'&:focus-visible': {
						outline: '2px solid ' + gold.bright,
						outlineOffset: '2px',
					},
					'&.Mui-disabled': {
						color: '#4a421f',
						backgroundColor: '#171300',
						borderColor: '#332a09',
					},
				},
				outlined: {
					color: gold.base,
					backgroundColor: 'transparent',
					borderColor: gold.deep,
					'&:hover': {
						backgroundColor: 'rgba(212,175,55,0.1)',
						borderColor: gold.base,
						color: gold.bright,
						boxShadow: '0 0 14px rgba(212,175,55,0.25)',
					},
				},
				text: {
					color: gold.base,
					backgroundColor: 'transparent',
					border: '1px solid transparent',
					'&:hover': {
						backgroundColor: 'rgba(212,175,55,0.08)',
						boxShadow: 'none',
					},
				},
			},
		},
		MuiPaper: {
			styleOverrides: {
				root: {
					backgroundImage: 'none',
					backgroundColor: 'rgba(9,10,14,0.92)',
					border: '1px solid rgba(212,175,55,0.22)',
					boxShadow: '0 0 0 1px rgba(0,0,0,0.6), 0 18px 40px rgba(0,0,0,0.55)',
				},
			},
		},
		MuiOutlinedInput: {
			styleOverrides: {
				root: {
					fontFamily: monoFont,
					backgroundColor: 'rgba(0,0,0,0.45)',
					'& .MuiOutlinedInput-notchedOutline': {borderColor: 'rgba(212,175,55,0.3)'},
					'&:hover .MuiOutlinedInput-notchedOutline': {borderColor: gold.deep},
					'&.Mui-focused .MuiOutlinedInput-notchedOutline': {
						borderColor: gold.base,
						boxShadow: '0 0 12px rgba(212,175,55,0.25)',
					},
				},
			},
		},
		MuiInputLabel: {
			styleOverrides: {root: {fontFamily: monoFont, color: '#b39a5c'}},
		},
		MuiFormLabel: {
			styleOverrides: {root: {fontFamily: monoFont}},
		},
		MuiTableCell: {
			styleOverrides: {
				root: {fontFamily: monoFont, borderColor: 'rgba(212,175,55,0.16)'},
				head: {
					color: gold.bright,
					backgroundColor: 'rgba(212,175,55,0.08)',
					fontWeight: 700,
					letterSpacing: '0.08em',
				},
			},
		},
		MuiChip: {
			styleOverrides: {
				root: {fontFamily: monoFont, letterSpacing: '0.05em'},
			},
		},
		MuiDialog: {
			styleOverrides: {
				paper: {backgroundColor: '#08090d'},
			},
		},
		MuiTabs: {
			styleOverrides: {
				indicator: {backgroundColor: gold.base, boxShadow: '0 0 12px rgba(212,175,55,0.6)'},
			},
		},
		MuiTab: {
			styleOverrides: {
				root: {fontFamily: monoFont, letterSpacing: '0.1em'},
			},
		},
	},
	palette: {
		mode: 'dark',
		background: {
			default: gold.ink,
			paper: '#08090d',
		},
		primary: {
			main: gold.base,
			light: gold.bright,
			dark: gold.deep,
			contrastText: gold.ink,
		},
		secondary: {
			main: '#b8860b',
			contrastText: gold.ink,
		},
		text: {
			primary: '#f0e2bd',
			secondary: '#a8935e',
			disabled: '#5b5233',
		},
		divider: 'rgba(212,175,55,0.16)',
		error: {main: '#e05a4d'},
		success: {main: '#7fb069'},
		warning: {main: '#e0a33c'},
		info: {main: '#6f9fd8'},
	},
});

export const maxMobileSize = 900;

export type LayoutProps = {
	children: React.ReactNode;
};

/** Global variables */
export const globalContext = React.createContext<GlobalVars>({
	isDesktop: true,
} as GlobalVars);

/** Site title (in <head>) */
export const siteTitle = 'CyberVT SummitCTF 2027';

/** Event timezone — everything on the site is event-local */
export const eventTimeZone = 'America/New_York';

/** Competition dates */
export const competitionDateTime = new Date('2027-03-20T10:30:00-04:00');
export const competitionEndDateTime = new Date('2027-03-21T15:00:00-04:00');
export const awardsDateTime = new Date('2027-03-21T16:00:00-04:00');

/** Kept for backwards compatibility with older copy */
export const studentCompetitionDateTime = competitionDateTime;

/**
 * The High Roller Room — a sealed, monitored room inside the casino.
 * Room rules are taken verbatim from the SummitCTF 2027 sponsorship & information packet.
 */
export const highRollerRoom = {
	name: 'The High Roller Room',
	tagline: '45 minutes. No AI. No internet. Just you and a Linux box.',
	blurb:
		'A locked-down room set up and monitored by CyberVT staff. Teams solve CTF challenges with only what the house deals them — no personal devices, no AI, no internet. Some challenges can only be reached from inside the room.',
	slotDurationMinutes: 45,
	minTeamSize: 1,
	maxTeamSize: 4,
	tablesPerSlot: 4,
	/** Competition dates the room runs against */
	days: [
		{
			id: 'day1',
			label: 'Day 1',
			date: '2027-03-20',
			weekday: 'Saturday',
			pretty: 'Saturday, March 20, 2027',
			/** The CTF pauses 1:00pm–2:50pm for the sponsor window, so no sessions are seeded then. */
			slotTimes: ['11:00', '12:00', '15:00', '16:00', '17:00', '18:00', '19:00'],
		},
		{
			id: 'day2',
			label: 'Day 2',
			date: '2027-03-21',
			weekday: 'Sunday',
			pretty: 'Sunday, March 21, 2027',
			slotTimes: ['10:00', '11:00', '12:00', '13:00'],
		},
	],
	rules: [
		{
			title: 'Taking a seat',
			points: [
				'Come in empty-handed. No laptops, phones, tablets, smartwatches, earbuds, headphones, or USB drives. Leave them with a teammate or check them at the door. Pen and paper are provided.',
				'Join the queue. Crews line up at the door to sign up, first-come, first-served.',
				'One crew, one laptop. Send as many or as few teammates as you like, but each crew gets only one laptop at a time.',
				'Be on time. If your crew is not at the door when called, the seat passes to the next crew in line.',
			],
		},
		{
			title: 'Your machine',
			points: [
				'A clean deal. Every session starts on a fresh virtual machine set up and monitored by CyberVT staff. Nothing carries over between sessions.',
				'Submit flags from inside. The scoreboard is reachable from the High Roller Room machine.',
			],
		},
		{
			title: 'Time at the table',
			points: [
				'45 minutes per session. The clock starts when your crew sits down.',
				'The clock keeps running. Bathroom breaks are fine, but your seat stays yours only until your session ends.',
				'No refunds on bad luck. Time lost to crashes or outages is not credited back.',
			],
		},
		{
			title: 'What happens at the table',
			points: [
				'No AI. No AI assistants, chatbots, copilots, or AI-powered tool features in a browser, terminal, or editor plugin.',
				'No internet. Solve with the tools on the machine and what is in your head.',
				'Challenges stay in the room. Challenge files and content may not be copied, photographed, written out, or transferred anywhere.',
				'Talk all you want. Teammates inside and outside may discuss challenges. You just cannot bring the challenges out.',
				'Hands off the house. Tampering with the machines (firmware, booting other media, opening hardware), the network, or the room itself is a violation.',
				'The house has the final word. CyberVT staff decisions are final.',
			],
		},
	],
	warning:
		'The High Roller Room is monitored the entire time it is open. A violation by any crew member disqualifies the entire crew.',
	bringList: ['Nothing. Come empty-handed.', 'Pen and paper are provided.', 'Your crew name and confirmation code.'],
};

/** Casino / gaming vocabulary used across the High Roller Room pages */
export const houseWords = {
	crew: 'Crew',
	seat: 'Seat',
	table: 'Table',
	session: 'Session',
	house: 'The House',
	code: 'Confirmation code',
};
