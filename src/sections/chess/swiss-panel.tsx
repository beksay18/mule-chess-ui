import { useRef, useState, useEffect } from 'react';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';

import {
  getSwissRequest,
  startSwissRoundRequest,
  recordSwissResultRequest,
  completeSwissRoundRequest,
  withdrawSwissPlayerRequest,
  reinstateSwissPlayerRequest,
} from 'src/api/tournament/swiss.api';

import {
  loadLocalSwiss,
  startLocalRound,
  formatSwissScore,
  recordLocalResult,
  setLocalWithdrawn,
  completeLocalRound,
} from './swiss-engine';
import { chessColors } from './theme';

import type { Registration } from './types';
import type { SwissState, SwissResultCode } from './swiss-engine';

type Props = {
  tournamentId: string;
  sectionId: string;
  totalRounds: number;
  entries: Registration[];
  onStatusChange?: (status: 'IN_PROGRESS' | 'COMPLETED') => void;
};

const GAME_RESULTS: { value: SwissResultCode; label: string }[] = [
  { value: 'WHITE_WIN', label: '1-0' },
  { value: 'DRAW', label: '½-½' },
  { value: 'BLACK_WIN', label: '0-1' },
];

const FORFEIT_RESULTS: { value: SwissResultCode; label: string }[] = [
  { value: 'BLACK_FORFEIT', label: 'Black forfeits · 1-0' },
  { value: 'WHITE_FORFEIT', label: 'White forfeits · 0-1' },
  { value: 'DOUBLE_FORFEIT', label: 'Double forfeit · 0-0' },
];

function ratingOf(value: string) {
  const parsed = Number(String(value ?? '').trim());
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function entriesOf(entries: Registration[]) {
  return entries.map((entry) => ({
    entryKey: entry.id,
    firstName: entry.firstName,
    lastName: entry.lastName,
    federationId: entry.federationId,
    rating: ratingOf(entry.rating),
  }));
}

function messageOf(error: unknown) {
  const response = (error as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message;
  return response || (error instanceof Error ? error.message : '') || 'Could not update the pairings.';
}

function playerLine(player: { firstName: string; lastName: string }) {
  return `${player.lastName}, ${player.firstName}`;
}

export function SwissSectionPanel({ tournamentId, sectionId, totalRounds, entries, onStatusChange }: Props) {
  const [swiss, setSwiss] = useState<SwissState | null>(null);
  const [remote, setRemote] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [viewRound, setViewRound] = useState<number | null>(null);
  const [forfeitFor, setForfeitFor] = useState<{ id: string; anchor: HTMLElement } | null>(null);
  const onStatusRef = useRef(onStatusChange);
  onStatusRef.current = onStatusChange;

  useEffect(() => {
    let cancelled = false;
    const local = loadLocalSwiss(tournamentId, sectionId, totalRounds);
    const applyLoaded = (loaded: SwissState) => {
      setSwiss(loaded);
      if (loaded.status === 'FINISHED') onStatusRef.current?.('COMPLETED');
      else if (loaded.currentRoundNumber > 0) onStatusRef.current?.('IN_PROGRESS');
    };
    getSwissRequest(tournamentId, sectionId)
      .then((remoteState) => {
        if (cancelled) return;
        const keepLocal = local.currentRoundNumber > 0 && remoteState.currentRoundNumber === 0;
        setRemote(!keepLocal);
        applyLoaded(keepLocal ? local : remoteState);
      })
      .catch(() => {
        if (cancelled) return;
        setRemote(false);
        applyLoaded(local);
      });
    return () => {
      cancelled = true;
    };
  }, [tournamentId, sectionId, totalRounds]);

  const run = async (action: () => Promise<SwissState> | SwissState) => {
    setBusy(true);
    setError('');
    try {
      const next = await action();
      setSwiss(next);
      if (next.status === 'FINISHED') onStatusChange?.('COMPLETED');
      else if ((swiss?.currentRoundNumber ?? 0) === 0 && next.currentRoundNumber > 0) onStatusChange?.('IN_PROGRESS');
    } catch (actionError) {
      setError(messageOf(actionError));
    } finally {
      setBusy(false);
    }
  };

  if (!swiss) {
    return (
      <Typography sx={{ mt: 2, color: chessColors.muted, fontSize: 14 }}>Loading pairings…</Typography>
    );
  }

  const roster = entriesOf(entries);
  const round = swiss.rounds.find((item) => item.number === (viewRound ?? swiss.currentRoundNumber)) ?? null;
  const inProgress = swiss.rounds.some((item) => item.status === 'IN_PROGRESS');
  const canStart = swiss.status !== 'FINISHED' && !inProgress && totalRounds > 0;
  const nextRound = swiss.currentRoundNumber + 1;
  const editable = Boolean(round && round.number === swiss.currentRoundNumber);
  const roundReady = Boolean(round && round.status === 'IN_PROGRESS' && round.pairings.every((pairing) => pairing.result));

  const start = () => run(() => (
    remote
      ? startSwissRoundRequest(tournamentId, sectionId, roster)
      : startLocalRound(tournamentId, sectionId, totalRounds, roster)
  ));

  const record = (pairingId: string, result: SwissResultCode) => run(() => (
    remote
      ? recordSwissResultRequest(tournamentId, sectionId, pairingId, result)
      : recordLocalResult(tournamentId, sectionId, pairingId, result)
  ));

  const complete = () => {
    if (!round) return;
    run(() => (
      remote
        ? completeSwissRoundRequest(tournamentId, sectionId, round.number)
        : completeLocalRound(tournamentId, sectionId, round.number)
    ));
  };

  const withdraw = (playerId: string, withdrawn: boolean) => run(() => {
    if (remote) {
      return withdrawn
        ? withdrawSwissPlayerRequest(tournamentId, sectionId, playerId)
        : reinstateSwissPlayerRequest(tournamentId, sectionId, playerId);
    }
    return setLocalWithdrawn(tournamentId, sectionId, playerId, withdrawn);
  });

  return (
    <Box>
      <Typography sx={{ color: '#2888A0', fontWeight: 800, fontSize: 12, letterSpacing: 1.1 }}>
        Pairings
      </Typography>
      <Typography sx={{ mt: 0.75, color: chessColors.muted, fontSize: 14 }}>
        {swiss.status === 'FINISHED'
          ? `Final standings · ${swiss.totalRounds} rounds`
          : swiss.currentRoundNumber
            ? `Round ${swiss.currentRoundNumber} of ${swiss.totalRounds || totalRounds}`
            : `${totalRounds || 0} rounds · not started`}
        {!remote && swiss.currentRoundNumber > 0 ? ' · saved in this browser' : ''}
      </Typography>
      {error && <Alert severity="error" sx={{ mt: 1.25 }}>{error}</Alert>}
      {swiss.status === 'FINISHED' && (
        <Alert severity="success" sx={{ mt: 1.25 }}>This section is finished. The table below is the final standing.</Alert>
      )}
      {!totalRounds && (
        <Typography sx={{ mt: 1, color: chessColors.muted, fontSize: 14 }}>Set the number of rounds before pairing.</Typography>
      )}

      {canStart && (
        <Button
          variant="contained"
          disabled={busy || (!roster.length && !swiss.players.some((player) => !player.withdrawn))}
          onClick={start}
          sx={{ mt: 1.25, textTransform: 'none', fontWeight: 700, bgcolor: '#175195', '&:hover': { bgcolor: '#124578' } }}
        >
          Start round {nextRound}
        </Button>
      )}
      {canStart && !roster.length && !swiss.players.length && (
        <Typography sx={{ mt: 1, color: chessColors.muted, fontSize: 14 }}>Add players to the entry list before starting a round.</Typography>
      )}

      {swiss.standings.length > 0 && (
        <Table size="small" sx={{ mt: 1.5 }}>
          <TableHead>
            <TableRow>
              <TableCell>Place</TableCell>
              <TableCell>Player</TableCell>
              <TableCell>Score</TableCell>
              <TableCell>Buchholz</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {swiss.standings.map((row) => (
              <TableRow key={row.playerId}>
                <TableCell>{row.place}</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#12325f' }}>
                  {row.name}
                  {row.withdrawn && <Chip size="small" label="Withdrawn" sx={{ ml: 1 }} />}
                </TableCell>
                <TableCell>{formatSwissScore(row.score)}</TableCell>
                <TableCell>{formatSwissScore(row.buchholz)}</TableCell>
                <TableCell align="right">
                  {!inProgress && swiss.status !== 'FINISHED' && (
                    <Button
                      size="small"
                      disabled={busy}
                      onClick={() => withdraw(row.playerId, !row.withdrawn)}
                      sx={{ textTransform: 'none', fontWeight: 700, color: row.withdrawn ? '#175195' : '#637381' }}
                    >
                      {row.withdrawn ? 'Reinstate' : 'Withdraw'}
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {swiss.rounds.length > 1 && (
        <Stack direction="row" spacing={0.75} useFlexGap sx={{ mt: 1.5, flexWrap: 'wrap' }}>
          {swiss.rounds.map((item) => (
            <Chip
              key={item.id}
              label={`Round ${item.number}`}
              clickable
              color={(viewRound ?? swiss.currentRoundNumber) === item.number ? 'primary' : 'default'}
              onClick={() => setViewRound(item.number)}
            />
          ))}
        </Stack>
      )}

      {round && (
        <Stack spacing={1} sx={{ mt: 1.5 }}>
          {round.pairings.map((pairing) => {
            const white = pairing.white ? playerLine(pairing.white) : null;
            const black = pairing.black ? playerLine(pairing.black) : null;
            return (
              <Box key={pairing.id} sx={{ px: 1.5, py: 1.25, borderRadius: 1.5, bgcolor: '#f7f9fc' }}>
                <Typography sx={{ fontWeight: 800, color: '#12325f' }}>
                  {pairing.bye ? 'Bye' : `Board ${pairing.board}`}
                </Typography>
                {pairing.bye && white ? (
                  <Typography sx={{ color: '#12325f' }}>{white} · 1 point</Typography>
                ) : (
                  <Stack spacing={0.75} sx={{ mt: 0.5 }}>
                    <Typography sx={{ color: '#12325f' }}>
                      <Box component="span" sx={{ fontWeight: 700 }}>White</Box> {white}
                    </Typography>
                    <Typography sx={{ color: '#12325f' }}>
                      <Box component="span" sx={{ fontWeight: 700 }}>Black</Box> {black}
                    </Typography>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                      <ToggleButtonGroup
                        exclusive
                        size="small"
                        disabled={!editable || busy}
                        value={GAME_RESULTS.some((item) => item.value === pairing.result) ? pairing.result : null}
                        onChange={(_event, value: SwissResultCode | null) => {
                          if (value) record(pairing.id, value);
                        }}
                      >
                        {GAME_RESULTS.map((item) => (
                          <ToggleButton key={item.value} value={item.value} sx={{ textTransform: 'none', fontWeight: 700 }}>
                            {item.label}
                          </ToggleButton>
                        ))}
                      </ToggleButtonGroup>
                      <Button
                        size="small"
                        disabled={!editable || busy}
                        onClick={(event) => setForfeitFor({ id: pairing.id, anchor: event.currentTarget })}
                        sx={{ textTransform: 'none', fontWeight: 700, color: pairing.result?.includes('FORFEIT') ? '#175195' : '#637381' }}
                      >
                        {FORFEIT_RESULTS.find((item) => item.value === pairing.result)?.label ?? 'Forfeit'}
                      </Button>
                    </Stack>
                  </Stack>
                )}
              </Box>
            );
          })}
          {round.status === 'IN_PROGRESS' && (
            <Button
              variant="contained"
              disabled={!roundReady || busy}
              onClick={complete}
              sx={{ alignSelf: 'flex-start', textTransform: 'none', fontWeight: 700, bgcolor: '#175195', '&:hover': { bgcolor: '#124578' } }}
            >
              Complete round {round.number}
            </Button>
          )}
          {round.status === 'IN_PROGRESS' && !roundReady && (
            <Typography sx={{ color: chessColors.muted, fontSize: 14 }}>Enter a result for every board to complete the round.</Typography>
          )}
        </Stack>
      )}

      <Menu anchorEl={forfeitFor?.anchor} open={Boolean(forfeitFor)} onClose={() => setForfeitFor(null)}>
        {FORFEIT_RESULTS.map((item) => (
          <MenuItem
            key={item.value}
            onClick={() => {
              const pairingId = forfeitFor?.id;
              setForfeitFor(null);
              if (pairingId) record(pairingId, item.value);
            }}
          >
            {item.label}
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
}
