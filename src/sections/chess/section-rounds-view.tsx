import { useParams, useNavigate } from 'react-router';

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { DashboardContent } from 'src/layouts/dashboard';

import { locationLabel, isSwissFormat, formatShortRange, sectionTimeControlLabel } from './format';
import { usePageTitle } from './site-shell';
import { SwissSectionPanel } from './swiss-panel';
import { useChessState, setSectionStatus, refreshTournamentsFromApi } from './store';
import { chessColors } from './theme';

export function SectionRoundsView() {
  usePageTitle('Rounds · Mule Chess');
  const navigate = useNavigate();
  const { tournamentId = '', sectionId = '' } = useParams();
  const chess = useChessState();
  const tournament = chess.tournaments.find((item) => item.id === tournamentId);
  const section = tournament?.sections.find((item) => item.id === sectionId);
  const entries = chess.registrations.filter((item) => item.tournamentId === tournamentId && item.sectionId === sectionId);

  const onStatusChange = async (status: 'IN_PROGRESS' | 'COMPLETED') => {
    setSectionStatus(tournamentId, sectionId, status);
    try {
      await refreshTournamentsFromApi();
    } catch {
      setSectionStatus(tournamentId, sectionId, status);
    }
  };

  return (
    <DashboardContent maxWidth="lg" sx={{ mb: 4 }}>
      <Button
        color="inherit"
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate('/manage-tournaments')}
        sx={{ mb: 2, textTransform: 'none', fontWeight: 700, color: '#175195' }}
      >
        Back to tournaments
      </Button>
      {!tournament || !section ? (
        <Typography sx={{ color: chessColors.muted }}>This section is no longer listed.</Typography>
      ) : (
        <Stack spacing={2}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#12325f' }}>{section.name}</Typography>
            <Typography sx={{ mt: 0.75, color: chessColors.muted }}>
              {tournament.name} · {locationLabel(tournament)} · {formatShortRange(tournament)}
            </Typography>
            <Typography sx={{ mt: 0.35, color: chessColors.muted }}>
              {[
                isSwissFormat(tournament.format) && section.rounds ? `${section.rounds} rounds` : '',
                sectionTimeControlLabel(section),
                `${entries.length} entered`,
              ].filter(Boolean).join(' · ')}
            </Typography>
          </Box>
          {tournament.format === 'swiss' ? (
            <SwissSectionPanel
              tournamentId={tournament.id}
              sectionId={section.id}
              totalRounds={section.rounds ?? 0}
              entries={entries}
              onStatusChange={(status) => { void onStatusChange(status); }}
            />
          ) : (
            <Typography sx={{ color: chessColors.muted }}>Rounds are available for Swiss sections.</Typography>
          )}
        </Stack>
      )}
    </DashboardContent>
  );
}
