import React, {useEffect, useState} from 'react';
import {
	Alert,
	Box,
	Button,
	Checkbox,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	FormControlLabel,
	IconButton,
	Stack,
	TextField,
	Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import {gold, highRollerRoom} from '../../src/config';
import {BookSeatInput, HrSlot} from '../../src/lib/hrr/types';
import {formatClock, endOfSession} from '../../src/lib/hrr/time';

type Props = {
	isOpen: boolean;
	slot: HrSlot | undefined;
	isBusy: boolean;
	error: string | undefined;
	onClose: () => void;
	onSubmit: (input: BookSeatInput) => void;
};

/** One player slot. The id keeps the rows stable when a player is removed. */
type MemberRow = {id: string; name: string};

let memberCounter = 0;

function nextMemberId(): string {
	memberCounter += 1;

	return `member-${memberCounter}`;
}

/** The deal: claim a seat for your crew. */
export default function SignupDialog({isOpen, slot, isBusy, error, onClose, onSubmit}: Props) {
	const [teamName, setTeamName] = useState('');
	const [affiliation, setAffiliation] = useState('');
	const [contactEmail, setContactEmail] = useState('');
	const [members, setMembers] = useState<MemberRow[]>([{id: nextMemberId(), name: ''}]);
	const [notes, setNotes] = useState('');
	const [agreed, setAgreed] = useState(false);
	const [localError, setLocalError] = useState<string>();

	useEffect(() => {
		if (isOpen) {
			setTeamName('');
			setAffiliation('');
			setContactEmail('');
			setMembers([{id: nextMemberId(), name: ''}]);
			setNotes('');
			setAgreed(false);
			setLocalError(undefined);
		}
	}, [isOpen]);

	if (!slot) {
		return null;
	}

	const endLabel = endOfSession(slot.startTime, slot.durationMinutes);

	const validate = (): boolean => {
		const crew = members.map(member => member.name.trim()).filter(Boolean);

		if (teamName.trim().length < 2) {
			setLocalError('Give your crew a name.');

			return false;
		}

		if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contactEmail.trim())) {
			setLocalError('Enter a valid contact email — it is how you look your seat back up.');

			return false;
		}

		if (crew.length < highRollerRoom.minTeamSize || crew.length > highRollerRoom.maxTeamSize) {
			setLocalError(`List between ${highRollerRoom.minTeamSize} and ${highRollerRoom.maxTeamSize} players.`);

			return false;
		}

		if (!agreed) {
			setLocalError('You have to agree to the rules of the house.');

			return false;
		}

		setLocalError(undefined);

		return true;
	};

	const submit = () => {
		if (!validate()) {
			return;
		}

		onSubmit({
			slotId: slot.id,
			teamName: teamName.trim(),
			affiliation: affiliation.trim(),
			contactEmail: contactEmail.trim(),
			members: members.map(member => member.name.trim()).filter(Boolean),
			notes: notes.trim(),
		});
	};

	return (
		<Dialog fullWidth open={isOpen} maxWidth='sm' onClose={isBusy ? undefined : onClose}>
			<DialogTitle sx={{fontFamily: 'monospace', letterSpacing: '0.08em'}}>
				<Typography variant='h5' className='gold-text'>
					Claim a seat
				</Typography>
				<Typography variant='caption' sx={{color: 'text.secondary', letterSpacing: '0.12em'}}>
					{formatClock(slot.startTime)} – {endLabel} · {slot.tablesCount} TABLES
				</Typography>
			</DialogTitle>

			<DialogContent>
				<Stack spacing={2} sx={{mt: 1}}>
					{(localError || error) && (
						<Alert severity='error' sx={{fontFamily: 'monospace', fontSize: '0.8rem'}}>
							{localError ?? error}
						</Alert>
					)}

					<TextField
						fullWidth
						required
						label='Crew name'
						value={teamName}
						helperText='What the house calls you at the door.'
						onChange={event => {
							setTeamName(event.target.value);
						}}
					/>

					<TextField
						fullWidth
						label='School / club / crew (optional)'
						value={affiliation}
						onChange={event => {
							setAffiliation(event.target.value);
						}}
					/>

					<TextField
						fullWidth
						required
						label='Contact email'
						value={contactEmail}
						type='email'
						helperText='Used to look the seat back up and to reach you if plans change.'
						onChange={event => {
							setContactEmail(event.target.value);
						}}
					/>

					<Box>
						<Typography variant='body2' sx={{mb: 1, color: 'text.secondary', letterSpacing: '0.08em'}}>
							PLAYERS ({members.filter(member => member.name.trim()).length}/{highRollerRoom.maxTeamSize})
						</Typography>
						<Stack spacing={1}>
							{members.map((member, index) => (
								<Box key={member.id} sx={{display: 'flex', gap: 1, alignItems: 'center'}}>
									<TextField
										fullWidth
										label={`Player ${index + 1}`}
										value={member.name}
										size='small'
										onChange={event => {
											const next = [...members];
											next[index] = {...member, name: event.target.value};
											setMembers(next);
										}}
									/>
									<IconButton
										size='small'
										disabled={members.length <= highRollerRoom.minTeamSize}
										aria-label='Remove player'
										onClick={() => {
											setMembers(members.filter(candidate => candidate.id !== member.id));
										}}
									>
										<RemoveIcon fontSize='small'/>
									</IconButton>
								</Box>
							))}
						</Stack>
						<Button
							size='small'
							startIcon={<AddIcon/>}
							disabled={members.length >= highRollerRoom.maxTeamSize}
							sx={{mt: 1}}
							onClick={() => {
								setMembers([...members, {id: nextMemberId(), name: ''}]);
							}}
						>
							ADD A PLAYER
						</Button>
					</Box>

					<TextField
						fullWidth
						multiline
						label='Anything the house should know? (optional)'
						value={notes}
						minRows={2}
						inputProps={{maxLength: 280}}
						helperText={`${notes.length}/280`}
						onChange={event => {
							setNotes(event.target.value);
						}}
					/>

					<FormControlLabel
						control={
							<Checkbox
								checked={agreed}
								sx={{color: gold.deep, '&.Mui-checked': {color: gold.base}}}
								onChange={event => {
									setAgreed(event.target.checked);
								}}
							/>
						}
						label={
							<Typography variant='body2' sx={{color: 'text.secondary'}}>
								My crew has read the rules of the house and understands that a violation disqualifies the entire crew.
							</Typography>
						}
					/>
				</Stack>
			</DialogContent>

			<DialogActions>
				<Button variant='text' disabled={isBusy} onClick={onClose}>
					CANCEL
				</Button>
				<Button variant='contained' disabled={isBusy} onClick={submit}>
					{isBusy ? 'DEALING…' : 'TAKE THE SEAT'}
				</Button>
			</DialogActions>
		</Dialog>
	);
}
