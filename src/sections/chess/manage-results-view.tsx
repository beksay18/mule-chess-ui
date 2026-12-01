import { useState, useEffect } from 'react';

import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import InputAdornment from '@mui/material/InputAdornment';
import OutlinedInput from '@mui/material/OutlinedInput';
import SearchIcon from '@mui/icons-material/Search';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';

import { listTournamentTypes } from 'src/api/tournament/tournament.api';
import { DashboardContent } from 'src/layouts/dashboard';

import { statusLabel, locationLabel, sectionStatus, isSwissFormat, formatShortRange, sectionTimeControlLabel } from './format';
import { usePageTitle } from './site-shell';
import { useChessState } from './store';

import type { TournamentTypeOption } from 'src/api/tournament/tournament.api';

// ----------------------------------------------------------------------

function formatLabel(types: TournamentTypeOption[], value: string) {
  return types.find((item) => item.code === value)?.label ?? '';
}

export function ManageResultsView() {
  usePageTitle('Results · Mule Chess');
  const chess = useChessState();
  const [types, setTypes] = useState<TournamentTypeOption[]>([]);
  const [query, setQuery] = useState('');
  const [pageIndex, setPageIndex] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  useEffect(() => {
    listTournamentTypes().then(setTypes).catch(() => undefined);
  }, []);

  const completed = chess.tournaments
    .flatMap((tournament) =>
      tournament.sections
        .filter((section) => sectionStatus(section, tournament) === 'COMPLETED')
        .map((section) => ({ tournament, section }))
    )
    .sort((a, b) => b.tournament.endDate.localeCompare(a.tournament.endDate) || a.section.name.localeCompare(b.section.name));

  const needle = query.trim().toLowerCase();
  const visible = needle
    ? completed.filter(({ tournament, section }) =>
        `${tournament.name} ${section.name} ${tournament.street || ''} ${tournament.city} ${tournament.state} ${tournament.organizer}`
          .toLowerCase()
          .includes(needle)
      )
    : completed;

  const pageRows = visible.slice(pageIndex * rowsPerPage, pageIndex * rowsPerPage + rowsPerPage);
  const from = visible.length === 0 ? 0 : pageIndex * rowsPerPage + 1;
  const to = Math.min((pageIndex + 1) * rowsPerPage, visible.length);

  return (
    <DashboardContent maxWidth="xl" sx={{ mb: 4 }}>
      <Card>
        <Toolbar sx={{ gap: 1.5, py: 2, px: 3 }}>
          <OutlinedInput
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPageIndex(0);
            }}
            placeholder="Search tournament..."
            startAdornment={
              <InputAdornment position="start">
                <SearchIcon sx={{ color: 'text.disabled' }} />
              </InputAdornment>
            }
            sx={{ width: { xs: '100%', sm: 280 }, height: 40 }}
          />
        </Toolbar>
        <TableContainer>
          <Table sx={{ minWidth: 800 }}>
            <TableHead>
              <TableRow>
                <TableCell>Tournament</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Location</TableCell>
                <TableCell>Tournament type</TableCell>
                <TableCell>Section</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Entered</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pageRows.map(({ tournament, section }) => {
                const count = chess.registrations.filter((item) => item.tournamentId === tournament.id && item.sectionId === section.id).length;
                const detail = [
                  isSwissFormat(tournament.format) && section.rounds ? `${section.rounds} rounds` : '',
                  sectionTimeControlLabel(section),
                ].filter(Boolean).join(' · ');
                return (
                  <TableRow key={`${tournament.id}-${section.id}`} hover>
                    <TableCell sx={{ fontWeight: 700, color: '#175195' }}>{tournament.name}</TableCell>
                    <TableCell>{formatShortRange(tournament)}</TableCell>
                    <TableCell>{locationLabel(tournament)}</TableCell>
                    <TableCell>{formatLabel(types, tournament.format)}</TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ color: '#12325f', fontWeight: 700 }}>{section.name}</Typography>
                      {detail && <Typography variant="caption" sx={{ color: '#637381' }}>{detail}</Typography>}
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={statusLabel('COMPLETED')}
                        sx={{ bgcolor: '#6373811f', color: '#637381', fontWeight: 700 }}
                      />
                    </TableCell>
                    <TableCell>{count}</TableCell>
                  </TableRow>
                );
              })}
              {pageRows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>
                    {completed.length === 0 ? 'No completed sections yet.' : 'No tournaments match.'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          page={pageIndex}
          count={visible.length}
          rowsPerPage={rowsPerPage}
          onPageChange={(_event, nextPage) => setPageIndex(nextPage)}
          onRowsPerPageChange={(event) => {
            setRowsPerPage(parseInt(event.target.value, 10));
            setPageIndex(0);
          }}
          rowsPerPageOptions={[10, 20, 40]}
          labelDisplayedRows={() => `${from}-${to} of ${visible.length}`}
        />
      </Card>
    </DashboardContent>
  );
}
