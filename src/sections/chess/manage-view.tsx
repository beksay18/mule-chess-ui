import { Fragment, useState, useEffect, type ComponentProps } from 'react';

import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import Container from '@mui/material/Container';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import OutlinedInput from '@mui/material/OutlinedInput';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import Step from '@mui/material/Step';
import StepLabel from '@mui/material/StepLabel';
import Stepper from '@mui/material/Stepper';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import SearchIcon from '@mui/icons-material/Search';
import dayjs from 'dayjs';

import { useNavigate } from 'react-router';

import { toEditorHtml, looksLikeHtml, articlePlainText, sanitizeArticleHtml } from 'src/sections/blog/article-html';
import { articleBodySx, DescriptionEditor } from 'src/sections/blog/description-editor';
import { listTournamentTypes, publishSectionRequest, createTournamentRequest, deleteTournamentRequest, updateTournamentRequest } from 'src/api/tournament/tournament.api';

import type { TournamentTypeOption } from 'src/api/tournament/tournament.api';
import { DashboardContent } from 'src/layouts/dashboard';

import { money, US_STATES, activeFee, ENTRY_FEES, statusLabel, entryPayload, isSwissFormat, withEntryFees, locationLabel, sectionStatus, hasTimeControl, ENTRY_FEE_FORM, formatShortRange, tournamentStatus, entryDeadlineLabel, sectionTimeControlLabel } from './format';
import { TimeControlPicker } from './time-control-picker';
import { SiteShell, usePageTitle } from './site-shell';
import {
  useChessState,
  removeRegistration,
  restoreSampleEvents,
  refreshTournamentsFromApi,
} from './store';
import { chessColors, registerButtonSx } from './theme';

import type { Tournament, TournamentDraft, TournamentFormat, TournamentStatus, TournamentSection } from './types';

function formatLabel(types: TournamentTypeOption[], value?: string) {
  return types.find((item) => item.code === value)?.label ?? '';
}

const STATUS_COLOR: Record<TournamentStatus, string> = {
  NEW: '#12325f',
  PUBLISHED: '#175195',
  IN_PROGRESS: '#2888A0',
  COMPLETED: '#637381',
};

function EditTournamentButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      size="small"
      variant="outlined"
      startIcon={<EditOutlinedIcon />}
      onClick={onClick}
      sx={{
        textTransform: 'none',
        fontWeight: 700,
        borderRadius: 2,
        color: '#175195',
        borderColor: '#175195',
        '&:hover': { borderColor: '#124578', bgcolor: 'rgba(23, 81, 149, 0.06)' },
      }}
    >
      Edit
    </Button>
  );
}

function DeleteTournamentDialog({
  tournament,
  onClose,
  onConfirm,
}: {
  tournament: Tournament | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={Boolean(tournament)} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 800, color: '#12325f' }}>Delete tournament</DialogTitle>
      <DialogContent>
        <Typography>Do you really want to delete this tournament?</Typography>
        {tournament && (
          <Box sx={{ mt: 1.5 }}>
            <Typography sx={{ fontWeight: 700, color: '#12325f' }}>{tournament.name}</Typography>
            <Typography variant="body2" sx={{ color: chessColors.muted }}>
              {locationLabel(tournament)} · {formatShortRange(tournament)}
            </Typography>
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} sx={{ textTransform: 'none', fontWeight: 700 }}>
          Cancel
        </Button>
        <Button variant="contained" color="error" onClick={onConfirm} sx={{ textTransform: 'none', fontWeight: 700 }}>
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function TournamentActionsMenu({
  canDelete,
  onEdit,
  onDelete,
}: {
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = () => setAnchor(null);

  return (
    <>
      <IconButton
        aria-label="Tournament actions"
        size="small"
        onClick={(event) => {
          event.stopPropagation();
          setAnchor(event.currentTarget);
        }}
      >
        <MoreVertIcon />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem
          onClick={() => {
            close();
            onEdit();
          }}
        >
          <EditOutlinedIcon fontSize="small" sx={{ mr: 1, color: '#175195' }} />
          Edit
        </MenuItem>
        {canDelete && (
          <MenuItem
            onClick={() => {
              close();
              onDelete();
            }}
            sx={{ color: 'error.main' }}
          >
            <DeleteOutlineIcon fontSize="small" sx={{ mr: 1 }} />
            Delete
          </MenuItem>
        )}
      </Menu>
    </>
  );
}

function DeleteTournamentButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      size="small"
      color="error"
      startIcon={<DeleteOutlineIcon />}
      onClick={onClick}
      sx={{ textTransform: 'none', fontWeight: 700 }}
    >
      Delete
    </Button>
  );
}

function NoticeToast({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <Snackbar
      open={Boolean(message)}
      autoHideDuration={4000}
      onClose={(_event, reason) => {
        if (reason === 'clickaway') return;
        onClose();
      }}
      anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      sx={{ top: { xs: 80, md: 88 } }}
    >
      <Alert severity="success" onClose={onClose} sx={{ alignItems: 'center', boxShadow: 2 }}>
        {message}
      </Alert>
    </Snackbar>
  );
}

function StatusChip({ status }: { status: TournamentStatus }) {
  const color = STATUS_COLOR[status];
  return <Chip size="small" label={statusLabel(status)} sx={{ bgcolor: `${color}1f`, color, fontWeight: 700 }} />;
}

function TournamentDetails({
  tournament,
  sectionId,
  typeLabel,
  entryCount,
  onBack,
  onEdit,
  onPublish,
  onDelete,
}: {
  tournament: Tournament;
  sectionId?: string | null;
  typeLabel: string;
  entryCount: number;
  onBack: () => void;
  onEdit: () => void;
  onPublish: (sectionId: string) => void;
  onDelete: () => void;
}) {
  const chess = useChessState();
  const navigate = useNavigate();
  const [descriptionOpen, setDescriptionOpen] = useState(false);
  const matching = sectionId ? tournament.sections.filter((section) => section.id === sectionId) : tournament.sections;
  const sections = matching.length ? matching : tournament.sections;
  const shownEntries = chess.registrations.filter(
    (item) => item.tournamentId === tournament.id && sections.some((section) => section.id === item.sectionId)
  ).length;
  const descriptionHtml = sanitizeArticleHtml(
    looksLikeHtml(tournament.description) ? tournament.description : toEditorHtml(tournament.description)
  );
  return (
    <Box>
      <Button
        color="inherit"
        startIcon={<ArrowBackIcon />}
        onClick={onBack}
        sx={{ mb: 2, textTransform: 'none', fontWeight: 700, color: '#175195' }}
      >
        Back to tournaments
      </Button>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: { sm: 'flex-start' }, mb: 2 }}>
        <Box>
          <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#12325f' }}>{tournament.name}</Typography>
          </Stack>
          <Typography sx={{ color: chessColors.muted, mt: 0.75 }}>
            {tournament.organizer} · {locationLabel(tournament)} · {formatShortRange(tournament)}
          </Typography>
          <Typography sx={{ color: chessColors.muted, mt: 0.35 }}>
            {typeLabel || 'Tournament'} · {shownEntries} entered
          </Typography>
          {articlePlainText(tournament.description) && (
            <Button
              onClick={() => setDescriptionOpen(true)}
              sx={{ mt: 0.75, px: 0, minWidth: 0, textTransform: 'none', fontWeight: 700, color: '#175195' }}
            >
              Read description
            </Button>
          )}
        </Box>
        <Stack direction="row" spacing={1}>
          <EditTournamentButton onClick={onEdit} />
          {entryCount === 0 && <DeleteTournamentButton onClick={onDelete} />}
        </Stack>
      </Stack>
      {sections.every((section) => sectionStatus(section, tournament) === 'NEW') && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Players cannot see this event until you publish it.
        </Alert>
      )}
      <Dialog open={descriptionOpen} onClose={() => setDescriptionOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1 }}>
          Description
          <IconButton aria-label="Close" onClick={() => setDescriptionOpen(false)}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ color: '#12325f', ...articleBodySx }} dangerouslySetInnerHTML={{ __html: descriptionHtml }} />
        </DialogContent>
      </Dialog>
      <Typography sx={{ color: '#2888A0', fontWeight: 800, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', mb: 1.25 }}>
        {sections.length === 1 ? 'Section' : 'Sections'}
      </Typography>
      <Stack spacing={1}>
        {sections.map((section) => {
          const priced = withEntryFees(section);
          const entries = chess.registrations
            .filter((item) => item.tournamentId === tournament.id && item.sectionId === section.id)
            .sort((a, b) => a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName));
          return (
            <Card key={section.id} sx={{ p: 2 }}>
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Typography sx={{ fontWeight: 800, color: '#12325f' }}>
                  {section.name}
                  {isSwissFormat(tournament.format) && section.rounds ? ` · ${section.rounds} rounds` : ''}
                  {sectionTimeControlLabel(section) ? ` · ${sectionTimeControlLabel(section)}` : ''}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexShrink: 0 }}>
                  <StatusChip status={sectionStatus(section, tournament)} />
                  {tournament.format === 'swiss' && (
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => navigate(`/manage-tournaments/${tournament.id}/sections/${section.id}`)}
                      sx={{ textTransform: 'none', fontWeight: 700, color: '#175195', borderColor: '#175195' }}
                    >
                      Rounds
                    </Button>
                  )}
                  {sectionStatus(section, tournament) === 'NEW' && (
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => onPublish(section.id)}
                      sx={{ textTransform: 'none', fontWeight: 700, bgcolor: '#175195', '&:hover': { bgcolor: '#124578' } }}
                    >
                      Publish
                    </Button>
                  )}
                </Stack>
              </Stack>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fit, minmax(170px, 1fr))' }, gap: 1.5, mt: 1.5 }}>
                {ENTRY_FEE_FORM.filter((item) => priced[item.enabled]).map((item) => (
                  <Box key={item.key}>
                    <Typography variant="caption" sx={{ display: 'block', fontWeight: 800, color: '#12325f' }}>
                      {item.label}
                    </Typography>
                    <Typography sx={{ fontWeight: 700, color: '#12325f' }}>{money(priced[item.fee] ?? 0)}</Typography>
                    <Typography variant="caption" sx={{ color: chessColors.muted }}>
                      {entryDeadlineLabel(priced[item.deadline], priced[item.time]) || 'Deadline not set'}
                    </Typography>
                  </Box>
                ))}
              </Box>
              <Typography sx={{ mt: 1.25, fontWeight: 700, color: '#175195' }}>Current fee {money(activeFee(section))}</Typography>
              <Box sx={{ mt: 2, pt: 1.5, borderTop: `1px solid ${chessColors.line}` }}>
                <Typography sx={{ color: '#2888A0', fontWeight: 800, fontSize: 12, letterSpacing: 1.1 }}>
                  ENTRY LIST · {entries.length} / {section.capacity}
                </Typography>
                {entries.length === 0 ? (
                  <Typography sx={{ mt: 1, color: chessColors.muted, fontSize: 14 }}>No entries yet.</Typography>
                ) : (
                  <Stack spacing={0.75} sx={{ mt: 1.25 }}>
                    {entries.map((entry) => (
                      <Stack
                        key={entry.id}
                        direction={{ xs: 'column', sm: 'row' }}
                        spacing={0.5}
                        sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, px: 1.5, py: 1, borderRadius: 1.5, bgcolor: '#f7f9fc' }}
                      >
                        <Typography sx={{ fontWeight: 700, color: '#12325f' }}>
                          {entry.lastName}, {entry.firstName}
                        </Typography>
                        <Typography variant="body2" sx={{ color: chessColors.muted }}>
                          {[entry.rating || 'Unrated', entry.federationId, entry.email, dayjs(entry.createdAt).format('MMM D, YYYY')].filter(Boolean).join(' · ')}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                )}
              </Box>
            </Card>
          );
        })}
      </Stack>
    </Box>
  );
}

function FormSectionTitle({ title, text }: { title: string; text: string }) {
  return (
    <Box sx={{ mb: 2 }}>
      <Typography sx={{ fontWeight: 800, color: '#12325f' }}>{title}</Typography>
      <Typography variant="body2" sx={{ color: chessColors.muted, mt: 0.25 }}>
        {text}
      </Typography>
    </Box>
  );
}

function FieldRequirement({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <Typography sx={{ color: '#d32f2f', fontSize: 12, fontWeight: 700, mb: 1.5, lineHeight: 1.4 }}>
      <Box component="span" sx={{ mr: 0.4 }}>*</Box>
      {text}
    </Typography>
  );
}

function RequiredField({
  message,
  fieldId,
  ...props
}: { message?: string; fieldId: string } & ComponentProps<typeof TextField>) {
  return (
    <Box id={fieldId}>
      <FieldRequirement text={message} />
      <TextField {...props} required fullWidth size="small" error={Boolean(message)} />
    </Box>
  );
}

function TournamentFormatDialog({
  open,
  types,
  value,
  onChange,
  onClose,
  onConfirm,
}: {
  open: boolean;
  types: TournamentTypeOption[];
  value: string;
  onChange: (value: TournamentFormat) => void;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1 }}>
        Choose Tournament Type
        <IconButton aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <FormControl component="fieldset" sx={{ width: '100%', mt: 0.5, px: 2, py: 1.5, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
          <FormLabel component="legend" sx={{ px: 0.5, fontSize: 14 }}>
            Tournament type
          </FormLabel>
          <RadioGroup value={value} onChange={(event) => onChange(event.target.value as TournamentFormat)}>
            {types.map((item) => (
              <FormControlLabel key={item.code} value={item.code} control={<Radio />} label={item.label} />
            ))}
          </RadioGroup>
        </FormControl>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
        <Button
          variant="contained"
          startIcon={<CheckIcon />}
          onClick={onConfirm}
          sx={{ textTransform: 'none', fontWeight: 700, bgcolor: '#175195', '&:hover': { bgcolor: '#124578' } }}
        >
          OK
        </Button>
        <Button
          variant="contained"
          color="error"
          startIcon={<CloseIcon />}
          onClick={onClose}
          sx={{ textTransform: 'none', fontWeight: 700 }}
        >
          Cancel
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ----------------------------------------------------------------------

function blankSection(): TournamentSection {
  return withEntryFees({
    id: crypto.randomUUID(),
    name: '',
    fee: null,
    rounds: 0,
    timeMinutes: 0,
    timeSeconds: 0,
    incrementSeconds: 0,
    timeDays: 0,
    capacity: 0,
    earlyFee: null,
    earlyDeadline: '',
    earlyDeadlineTime: '',
    regularFee: null,
    regularDeadline: '',
    regularDeadlineTime: '',
    lateFee: null,
    lateDeadline: '',
    lateDeadlineTime: '',
    onsiteFee: null,
    onsiteDeadline: '',
    onsiteDeadlineTime: '',
  });
}

function blankDraft(): TournamentDraft {
  return {
    name: '',
    organizer: 'Mule Chess Club',
    street: '',
    city: '',
    state: 'MO',
    startDate: '',
    startTime: '',
    endDate: '',
    registrationCloses: '',
    registrationClosesTime: '',
    description: '',
    timeControl: 'regular',
    format: 'swiss',
    status: 'NEW',
    sections: [blankSection()],
  };
}

function toDraft(tournament: Tournament): TournamentDraft {
  return {
    name: tournament.name,
    organizer: tournament.organizer,
    street: tournament.street || '',
    city: tournament.city,
    state: tournament.state,
    startDate: tournament.startDate,
    startTime: tournament.startTime || '',
    endDate: tournament.endDate,
    registrationCloses: tournament.registrationCloses,
    registrationClosesTime: tournament.registrationClosesTime || '',
    description: tournament.description,
    timeControl: tournament.timeControl,
    format: tournament.format || 'swiss',
    status: tournamentStatus(tournament),
    sections: tournament.sections.map((section) => withEntryFees(section)),
  };
}

function calendarDay(value: string) {
  return value.slice(0, 10);
}

function detailFieldErrors(draft: TournamentDraft) {
  const errors: Record<string, string> = {};
  if (!draft.name.trim()) errors.name = 'Enter a tournament name.';
  if (!draft.organizer.trim()) errors.organizer = 'Enter an organizer.';
  if (!draft.street.trim()) errors.street = 'Enter a street.';
  if (!draft.city.trim()) errors.city = 'Enter a city.';
  if (!draft.state.trim()) errors.state = 'Enter a state.';
  if (!draft.startDate) errors.startDate = 'Enter the start date.';
  if (!draft.startTime) errors.startTime = 'Enter the start time.';
  if (!draft.endDate) errors.endDate = 'Enter the end date.';
  else if (draft.startDate && calendarDay(draft.endDate) < calendarDay(draft.startDate)) {
    errors.endDate = 'The end date can be the same day as the start date, or a later day.';
  }
  if (!draft.registrationCloses) errors.registrationCloses = 'Enter the registration deadline.';
  else if (draft.endDate && calendarDay(draft.registrationCloses) > calendarDay(draft.endDate)) {
    errors.registrationCloses = 'Registration has to close on or before the last day.';
  }
  if (!draft.registrationClosesTime) errors.registrationClosesTime = 'Enter the time registration closes.';
  if (!articlePlainText(draft.description)) errors.description = 'Add a description players will read before they register.';
  return errors;
}

type SectionProblems = Partial<Record<
  | 'name'
  | 'rounds'
  | 'capacity'
  | 'timeControl'
  | 'entries'
  | 'earlyFee'
  | 'earlyDeadline'
  | 'earlyDeadlineTime'
  | 'regularFee'
  | 'regularDeadline'
  | 'regularDeadlineTime'
  | 'lateFee'
  | 'lateDeadline'
  | 'lateDeadlineTime'
  | 'onsiteFee'
  | 'onsiteDeadline'
  | 'onsiteDeadlineTime',
  string
>>;

function sectionFieldErrors(draft: TournamentDraft) {
  const errors: Record<string, SectionProblems> = {};
  draft.sections.forEach((section) => {
    const priced = withEntryFees(section);
    const item: SectionProblems = {};
    if (!priced.name.trim()) item.name = 'Enter a section name.';
    if (isSwissFormat(draft.format) && (!priced.rounds || priced.rounds < 1)) item.rounds = 'Enter the number of rounds.';
    if (Number.isNaN(priced.capacity) || priced.capacity < 1) item.capacity = 'Enter room for at least one player.';
    if ((priced.timeSeconds || 0) > 59) item.timeControl = 'Enter seconds from 0 to 59.';
    else if (!hasTimeControl(priced)) item.timeControl = 'Choose a time control.';
    const chosen = ENTRY_FEES.filter((entry) => priced[entry.enabled]);
    if (!chosen.length) item.entries = 'Choose at least one entry fee.';
    let previous = '';
    chosen.forEach((entry) => {
      const amount = priced[entry.fee];
      const deadline = priced[entry.deadline];
      const time = priced[entry.time];
      const article = entry.key === 'early' ? 'an' : 'a';
      if (amount === null || Number.isNaN(amount) || amount < 0) {
        item[entry.fee] = `Enter ${article} ${entry.label.toLowerCase()} fee of zero or more.`;
      }
      if (!deadline) item[entry.deadline] = `Enter the ${entry.label.toLowerCase()} deadline.`;
      if (!time) item[entry.time] = `Enter the ${entry.label.toLowerCase()} deadline time.`;
      const stamp = deadline && time ? `${deadline}T${time}` : '';
      if (stamp && previous && stamp < previous) {
        item[entry.deadline] = `The ${entry.label.toLowerCase()} deadline has to be on or after the previous deadline.`;
      }
      if (stamp) previous = stamp;
    });
    if (Object.keys(item).length) errors[section.id] = item;
  });
  return errors;
}

function firstSectionField(errors: ReturnType<typeof sectionFieldErrors>) {
  const [sectionId, item] = Object.entries(errors)[0] || [];
  if (!sectionId || !item) return '';
  const order = [
    'name',
    'rounds',
    'capacity',
    'timeControl',
    'entries',
    'regularFee',
    'regularDeadline',
    'regularDeadlineTime',
    'earlyFee',
    'earlyDeadline',
    'earlyDeadlineTime',
    'lateFee',
    'lateDeadline',
    'lateDeadlineTime',
    'onsiteFee',
    'onsiteDeadline',
    'onsiteDeadlineTime',
  ] as const;
  const field = order.find((key) => item[key]) || 'name';
  return `tournament-section-${sectionId}-${field}`;
}

export function ManageView({ embedded = false }: { embedded?: boolean }) {
  usePageTitle(embedded ? 'Tournaments · Mule Chess' : 'Organize · Mule Chess');
  const chess = useChessState();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<TournamentDraft>(blankDraft);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [formatOpen, setFormatOpen] = useState(false);
  const [formatChoice, setFormatChoice] = useState<TournamentFormat>('swiss');
  const [tournamentTypes, setTournamentTypes] = useState<TournamentTypeOption[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [step, setStep] = useState(0);
  const [detailsChecked, setDetailsChecked] = useState(false);
  const [sectionsChecked, setSectionsChecked] = useState(false);
  const [query, setQuery] = useState('');
  const [listStatus, setListStatus] = useState<'all' | Exclude<TournamentStatus, 'COMPLETED'>>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Tournament | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  useEffect(() => {
    listTournamentTypes()
      .then((rows) => {
        setTournamentTypes(rows);
        setFormatChoice((current) => (rows.some((row) => row.code === current) ? current : (rows[0]?.code as TournamentFormat) || current));
      })
      .catch(() => undefined);
  }, []);

  const tournaments = [...chess.tournaments].sort((a, b) => b.startDate.localeCompare(a.startDate));
  const entries = chess.registrations.filter((item) => item.tournamentId === editingId);

  const patch = (partial: Partial<TournamentDraft>) => setDraft((current) => ({ ...current, ...partial }));

  const updateSection = (id: string, partial: Partial<TournamentSection>) => {
    setDraft((current) => ({
      ...current,
      sections: current.sections.map((section) => (section.id === id ? { ...section, ...partial } : section)),
    }));
  };

  const startNew = () => {
    setEditingId(null);
    setSelectedId(null);
    setSelectedSectionId(null);
    setDraft(blankDraft());
    setStep(0);
    setDetailsChecked(false);
    setSectionsChecked(false);
    setError('');
    setNotice('');
  };

  const startEdit = (tournament: Tournament) => {
    setEditingId(tournament.id);
    setDraft(toDraft(tournament));
    setShowForm(true);
    setStep(0);
    setDetailsChecked(false);
    setSectionsChecked(false);
    setError('');
    setNotice('');
  };

  const confirmFormat = () => {
    setEditingId(null);
    setSelectedId(null);
    setSelectedSectionId(null);
    setDraft({ ...blankDraft(), format: formatChoice });
    setShowForm(true);
    setStep(0);
    setDetailsChecked(false);
    setSectionsChecked(false);
    setFormatOpen(false);
    setError('');
    setNotice('');
  };

  const revealField = (fieldId: string) => {
    requestAnimationFrame(() => {
      document.getElementById(fieldId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  const goToStep = (next: number) => {
    if (next === step) return;
    if (next > 0) {
      setDetailsChecked(true);
      const problems = detailFieldErrors(draft);
      const first = Object.keys(problems)[0];
      if (first) {
        setNotice('');
        revealField(`tournament-${first}`);
        return;
      }
    }
    setStep(next);
  };

  const save = async () => {
    const details = detailFieldErrors(draft);
    const sections = sectionFieldErrors(draft);
    const firstDetail = Object.keys(details)[0];
    const firstSection = firstSectionField(sections);
    if (firstDetail || firstSection) {
      setNotice('');
      if (firstDetail) {
        setDetailsChecked(true);
        setStep(0);
        revealField(`tournament-${firstDetail}`);
      } else {
        setSectionsChecked(true);
        revealField(firstSection);
      }
      return;
    }
    try {
      const payload = { ...draft, sections: draft.sections.map(entryPayload) };
      const saved = editingId
        ? await updateTournamentRequest(editingId, payload)
        : await createTournamentRequest(payload);
      await refreshTournamentsFromApi();
      setEditingId(saved.id);
      setDraft(toDraft(saved));
      if (embedded) {
        setShowForm(false);
        setStep(0);
      }
      setNotice(editingId ? 'Tournament updated.' : 'Tournament saved as New. Publish it from the list when players should see it.');
      setError('');
    } catch (saveError: any) {
      setNotice('');
      setError(saveError?.response?.data?.message || 'Could not save the tournament.');
    }
  };

  const remove = async () => {
    if (!pendingDelete) return;
    const tournament = pendingDelete;
    const registered = chess.registrations.some((item) => item.tournamentId === tournament.id);
    setPendingDelete(null);
    if (registered) return;
    try {
      await deleteTournamentRequest(tournament.id);
      await refreshTournamentsFromApi();
      if (editingId === tournament.id) startNew();
      if (selectedId === tournament.id) {
        setSelectedId(null);
        setSelectedSectionId(null);
      }
      setNotice('Tournament deleted.');
      setError('');
    } catch (deleteError: any) {
      setNotice('');
      setError(deleteError?.response?.data?.message || 'Could not delete the tournament.');
    }
  };

  const publish = async (tournament: Tournament, sectionId: string) => {
    try {
      await publishSectionRequest(tournament.id, sectionId);
      await refreshTournamentsFromApi();
      setNotice('Section published. Players can register for it from the tournaments list.');
      setError('');
    } catch (publishError: any) {
      setNotice('');
      setError(publishError?.response?.data?.message || 'Could not publish the section.');
    }
  };

  const groups = tournaments
    .map((tournament) => ({
      tournament,
      sections: tournament.sections.filter((section) => sectionStatus(section, tournament) !== 'COMPLETED'),
    }))
    .filter((group) => group.sections.length > 0);
  const sectionCount = (status: 'NEW' | 'PUBLISHED' | 'IN_PROGRESS') =>
    groups.reduce(
      (sum, group) => sum + group.sections.filter((section) => sectionStatus(section, group.tournament) === status).length,
      0
    );
  const needle = query.trim().toLowerCase();
  const visible = groups
    .filter((group) => {
      const tournament = group.tournament;
      if (!needle) return true;
      return `${tournament.name} ${tournament.street || ''} ${tournament.city} ${tournament.state} ${tournament.organizer}`.toLowerCase().includes(needle);
    })
    .map((group) => ({
      ...group,
      sections: listStatus === 'all'
        ? group.sections
        : group.sections.filter((section) => sectionStatus(section, group.tournament) === listStatus),
    }))
    .filter((group) => group.sections.length > 0);
  const pageRows = visible.slice(pageIndex * rowsPerPage, pageIndex * rowsPerPage + rowsPerPage);
  const from = visible.length === 0 ? 0 : pageIndex * rowsPerPage + 1;
  const to = Math.min((pageIndex + 1) * rowsPerPage, visible.length);
  const counts = {
    all: groups.reduce((sum, group) => sum + group.sections.length, 0),
    NEW: sectionCount('NEW'),
    PUBLISHED: sectionCount('PUBLISHED'),
    IN_PROGRESS: sectionCount('IN_PROGRESS'),
  };

  const selectedTournament = tournaments.find((item) => item.id === selectedId) ?? null;

  if (!showForm && selectedTournament) {
    const details = (
      <Box sx={{ mb: 4 }}>
        <NoticeToast message={notice} onClose={() => setNotice('')} />
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <TournamentDetails
          tournament={selectedTournament}
          sectionId={selectedSectionId}
          typeLabel={formatLabel(tournamentTypes, selectedTournament.format)}
          entryCount={chess.registrations.filter((item) => item.tournamentId === selectedTournament.id).length}
          onBack={() => {
            setSelectedId(null);
            setSelectedSectionId(null);
          }}
          onEdit={() => startEdit(selectedTournament)}
          onPublish={(sectionId) => publish(selectedTournament, sectionId)}
          onDelete={() => setPendingDelete(selectedTournament)}
        />
      </Box>
    );
    const withDialog = (
      <>
        {details}
        <DeleteTournamentDialog tournament={pendingDelete} onClose={() => setPendingDelete(null)} onConfirm={remove} />
      </>
    );
    if (embedded) return <DashboardContent maxWidth="lg" sx={{ mb: 4 }}>{withDialog}</DashboardContent>;
    return <SiteShell><Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>{withDialog}</Container></SiteShell>;
  }

  if (embedded && !showForm) {
    return (
      <DashboardContent maxWidth="xl" sx={{ mb: 4 }}>
        <Stack direction="row" sx={{ justifyContent: 'flex-end', mb: 2 }}>
          <Button
            variant="contained"
            onClick={() => {
              setFormatChoice('swiss');
              setFormatOpen(true);
            }}
            sx={{ textTransform: 'none', fontWeight: 700, bgcolor: '#175195', '&:hover': { bgcolor: '#124578' } }}
          >
            Host New Event
          </Button>
        </Stack>
        <NoticeToast message={notice} onClose={() => setNotice('')} />
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Card>
          <Tabs
            value={listStatus}
            onChange={(_event, value) => {
              setListStatus(value);
              setPageIndex(0);
            }}
            variant="scrollable"
            scrollButtons="auto"
            sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}
          >
            <Tab value="all" label={`All (${counts.all})`} />
            <Tab value="NEW" label={`New (${counts.NEW})`} />
            <Tab value="PUBLISHED" label={`Published (${counts.PUBLISHED})`} />
            <Tab value="IN_PROGRESS" label={`In progress (${counts.IN_PROGRESS})`} />
          </Tabs>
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
                  <TableCell>Sections</TableCell>
                  <TableCell>Rounds</TableCell>
                  <TableCell>Time</TableCell>
                  <TableCell>Tournament</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Location</TableCell>
                  <TableCell>Tournament type</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Entered</TableCell>
                  <TableCell align="right" />
                </TableRow>
              </TableHead>
              <TableBody>
                {pageRows.map(({ tournament, sections }) => {
                  const count = chess.registrations.filter((item) => item.tournamentId === tournament.id).length;
                  const rows = sections.length ? sections : [null];
                  return (
                  <Fragment key={tournament.id}>
                  {rows.map((section) => {
                    const rounds = section && isSwissFormat(tournament.format) && section.rounds ? section.rounds : null;
                    const time = section ? sectionTimeControlLabel(section) : '';
                    const entered = section
                      ? chess.registrations.filter((item) => item.tournamentId === tournament.id && item.sectionId === section.id).length
                      : 0;
                    return (
                      <TableRow
                        key={`${tournament.id}-${section?.id ?? 'none'}`}
                        hover
                        onClick={() => {
                          setSelectedId(tournament.id);
                          setSelectedSectionId(section?.id ?? null);
                        }}
                        sx={{ cursor: 'pointer' }}
                      >
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          {section ? (
                            <Typography variant="body2" sx={{ color: '#12325f', fontWeight: 700, whiteSpace: 'nowrap' }}>
                              {section.name}
                            </Typography>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{rounds ?? '—'}</TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{time || '—'}</TableCell>
                        <TableCell sx={{ verticalAlign: 'top', whiteSpace: 'nowrap' }}>
                          <Button
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedId(tournament.id);
                              setSelectedSectionId(section?.id ?? null);
                            }}
                            sx={{ p: 0, minWidth: 0, justifyContent: 'flex-start', fontWeight: 700, textTransform: 'none', color: '#175195', whiteSpace: 'nowrap' }}
                          >
                            {tournament.name}
                          </Button>
                        </TableCell>
                        <TableCell sx={{ verticalAlign: 'top', whiteSpace: 'nowrap' }}>{formatShortRange(tournament)}</TableCell>
                        <TableCell sx={{ verticalAlign: 'top', whiteSpace: 'nowrap' }}>{[tournament.city, tournament.state].filter(Boolean).join(', ')}</TableCell>
                        <TableCell sx={{ verticalAlign: 'top' }}>{formatLabel(tournamentTypes, tournament.format)}</TableCell>
                        <TableCell sx={{ verticalAlign: 'top' }}>
                          {section && (
                            <Stack spacing={0.75} sx={{ alignItems: 'flex-start' }}>
                              <StatusChip status={sectionStatus(section, tournament)} />
                              {sectionStatus(section, tournament) === 'NEW' && (
                                <Button size="small" onClick={(event) => { event.stopPropagation(); publish(tournament, section.id); }} sx={{ fontWeight: 700, color: '#175195' }}>
                                  Publish
                                </Button>
                              )}
                            </Stack>
                          )}
                        </TableCell>
                        <TableCell>{entered}</TableCell>
                        <TableCell align="right" sx={{ verticalAlign: 'top', width: 56 }} onClick={(event) => event.stopPropagation()}>
                          <TournamentActionsMenu
                            canDelete={count === 0}
                            onEdit={() => startEdit(tournament)}
                            onDelete={() => setPendingDelete(tournament)}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  </Fragment>
                  );
                })}
                {pageRows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={10} sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>
                      No tournaments match.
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
        <TournamentFormatDialog
          open={formatOpen}
          types={tournamentTypes}
          value={formatChoice}
          onChange={setFormatChoice}
          onClose={() => setFormatOpen(false)}
          onConfirm={confirmFormat}
        />
        <DeleteTournamentDialog tournament={pendingDelete} onClose={() => setPendingDelete(null)} onConfirm={remove} />
      </DashboardContent>
    );
  }

  const detailProblems = detailsChecked ? detailFieldErrors(draft) : {};
  const sectionProblems = sectionsChecked ? sectionFieldErrors(draft) : {};

  const page = (
      <Container maxWidth="lg" disableGutters={embedded} sx={{ py: embedded ? 0 : { xs: 3, md: 5 } }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'flex-start' }, gap: 2, mb: 2.5 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#12325f' }}>
              {embedded ? (editingId ? 'Edit tournament' : 'Host new event') : 'Organize'}
            </Typography>
            <Typography sx={{ color: chessColors.muted, mt: 0.5 }}>
              {editingId
                ? 'Players register from the public list after you publish.'
                : 'This event is saved as New. Publish it from the list when players should see it.'}
            </Typography>
            <Chip
              size="small"
              label={formatLabel(tournamentTypes, draft.format) || 'Tournament type'}
              sx={{ mt: 1.25, fontWeight: 700, color: '#12325f', bgcolor: 'rgba(40, 136, 160, 0.14)' }}
            />
          </Box>
          {embedded ? (
            <Button
              color="inherit"
              startIcon={<ArrowBackIcon />}
              onClick={() => { setShowForm(false); setStep(0); }}
              sx={{ textTransform: 'none', fontWeight: 700, color: '#175195' }}
            >
              Back to tournaments
            </Button>
          ) : (
            <Button variant="outlined" onClick={startNew}>
              New tournament
            </Button>
          )}
        </Stack>

        <NoticeToast message={notice} onClose={() => setNotice('')} />

        {!embedded && <Stack spacing={1} sx={{ mb: 4 }}>
          {tournaments.filter((tournament) => tournament.sections.some((section) => sectionStatus(section, tournament) !== 'COMPLETED')).map((tournament) => {
            const count = chess.registrations.filter((item) => item.tournamentId === tournament.id).length;
            const selected = tournament.id === editingId;
            return (
              <Stack
                key={tournament.id}
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1}
                sx={{
                  alignItems: { sm: 'center' },
                  p: 1.5,
                  borderRadius: 1,
                  border: `1px solid ${selected ? chessColors.link : chessColors.line}`,
                  bgcolor: selected ? '#f4f8fd' : '#fff',
                }}
              >
                <Box sx={{ flex: 1 }}>
                  <Button
                    onClick={() => setSelectedId(tournament.id)}
                    sx={{ p: 0, minWidth: 0, fontWeight: 700, textTransform: 'none', color: '#175195' }}
                  >
                    {tournament.name}
                  </Button>
                  <Typography variant="body2" sx={{ color: chessColors.muted }}>
                    {formatShortRange(tournament)} · {locationLabel(tournament)} · {tournament.sections.map((section) => `${section.name} (${statusLabel(sectionStatus(section, tournament))})`).join(', ')} · {count} entered
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1}>
                  <EditTournamentButton onClick={() => startEdit(tournament)} />
                  {count === 0 && <DeleteTournamentButton onClick={() => setPendingDelete(tournament)} />}
                </Stack>
              </Stack>
            );
          })}
        </Stack>}

        <Card
          sx={{
            '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#175195' },
            '& .MuiInputLabel-root.Mui-focused': { color: '#175195' },
            '& .MuiFormLabel-asterisk': { color: '#d32f2f' },
          }}
        >
          <Box sx={{ px: { xs: 2, md: 3 }, pt: 3 }}>
            <Stepper
              activeStep={step}
              sx={{
                '& .MuiStepIcon-root.Mui-active, & .MuiStepIcon-root.Mui-completed': { color: '#175195' },
                '& .MuiStepLabel-label': { fontWeight: 700 },
              }}
            >
              {['Tournament Details', 'Sections'].map((label, index) => (
                <Step key={label} completed={step > index}>
                  <StepLabel onClick={() => goToStep(index)} sx={{ cursor: 'pointer' }}>
                    {label}
                  </StepLabel>
                </Step>
              ))}
            </Stepper>
          </Box>

          {step === 0 && (
          <>
          <Box sx={{ px: { xs: 2, md: 3 }, py: 3 }}>
            <FormSectionTitle title="Event" text="The name players see on the public list." />
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 8 }}>
                <RequiredField fieldId="tournament-name" label="Name" message={detailProblems.name} value={draft.name} onChange={(event) => patch({ name: event.target.value })} />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <RequiredField fieldId="tournament-organizer" label="Organizer" message={detailProblems.organizer} value={draft.organizer} onChange={(event) => patch({ organizer: event.target.value })} />
              </Grid>
            </Grid>
          </Box>

          <Divider />

          <Box sx={{ px: { xs: 2, md: 3 }, py: 3 }}>
            <FormSectionTitle title="Place and dates" text="Where the games are played and when registration closes." />
            <Grid container spacing={2}>
              <Grid size={{ xs: 12 }}>
                <RequiredField fieldId="tournament-street" label="Street" message={detailProblems.street} value={draft.street} onChange={(event) => patch({ street: event.target.value })} />
              </Grid>
              <Grid size={{ xs: 12, sm: 8, md: 8 }}>
                <RequiredField fieldId="tournament-city" label="City" message={detailProblems.city} value={draft.city} onChange={(event) => patch({ city: event.target.value })} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4, md: 4 }}>
                <RequiredField fieldId="tournament-state" select label="State" message={detailProblems.state} value={draft.state} onChange={(event) => patch({ state: event.target.value })}>
                  {US_STATES.map((code) => (
                    <MenuItem key={code} value={code}>
                      {code}
                    </MenuItem>
                  ))}
                </RequiredField>
              </Grid>
              <Grid size={{ xs: 6, md: 4 }}>
                <RequiredField
                  fieldId="tournament-startDate"
                  type="date"
                  label="Starts"
                  message={detailProblems.startDate}
                  value={draft.startDate}
                  onChange={(event) => patch({ startDate: event.target.value })}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
              <Grid size={{ xs: 6, md: 4 }}>
                <RequiredField
                  fieldId="tournament-startTime"
                  type="time"
                  label="Start time"
                  message={detailProblems.startTime}
                  value={draft.startTime}
                  onChange={(event) => patch({ startTime: event.target.value })}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <RequiredField
                  fieldId="tournament-endDate"
                  type="date"
                  label="Ends"
                  message={detailProblems.endDate}
                  value={draft.endDate}
                  onChange={(event) => patch({ endDate: event.target.value })}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
              <Grid size={{ xs: 6, md: 4 }}>
                <RequiredField
                  fieldId="tournament-registrationCloses"
                  type="date"
                  label="Registration closes"
                  message={detailProblems.registrationCloses}
                  value={draft.registrationCloses}
                  onChange={(event) => patch({ registrationCloses: event.target.value })}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
              <Grid size={{ xs: 6, md: 4 }}>
                <RequiredField
                  fieldId="tournament-registrationClosesTime"
                  type="time"
                  label="Closes at"
                  message={detailProblems.registrationClosesTime}
                  value={draft.registrationClosesTime}
                  onChange={(event) => patch({ registrationClosesTime: event.target.value })}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
            </Grid>
          </Box>

          <Divider />

          <Box sx={{ px: { xs: 2, md: 3 }, py: 3 }}>
            <FormSectionTitle title="About the event" text="Write the note players read before they register. Style it with headings, lists, and links." />
            <DescriptionEditor
              value={draft.description}
              onChange={(description) => patch({ description })}
              label="Description"
              required
              error={detailProblems.description}
              placeholder="Write what players should know. Headings, lists, quotes, and links are available above."
              caption="This is the description players see on the tournament page."
            />
          </Box>
          </>
          )}

          {step === 1 && (
          <Box sx={{ px: { xs: 2, md: 3 }, py: 3 }}>
            <FormSectionTitle title="Sections" text="Regular entry comes first. Turn on early, late, or onsite entry only when that fee applies." />
            <Stack spacing={2}>
              {draft.sections.map((section, index) => (
                <Box
                  key={section.id}
                  sx={{ borderRadius: 2, border: '1px solid #DFE3E8', bgcolor: '#fff', overflow: 'hidden' }}
                >
                  <Stack
                    direction="row"
                    sx={{ alignItems: 'center', gap: 1.25, px: 2, py: 1.25, bgcolor: '#f4f8fd', borderBottom: '1px solid #DFE3E8' }}
                  >
                    <Box
                      sx={{
                        width: 28,
                        height: 28,
                        borderRadius: 1,
                        bgcolor: '#175195',
                        color: '#fff',
                        display: 'grid',
                        placeItems: 'center',
                        fontWeight: 800,
                        fontSize: 13,
                        flexShrink: 0,
                      }}
                    >
                      {index + 1}
                    </Box>
                    <Typography sx={{ flex: 1, fontWeight: 800, color: '#12325f' }}>
                      {section.name.trim() || `Section ${index + 1}`}
                    </Typography>
                    <IconButton
                      aria-label={`Remove ${section.name || 'section'}`}
                      disabled={draft.sections.length === 1}
                      onClick={() => patch({ sections: draft.sections.filter((item) => item.id !== section.id) })}
                      sx={{ color: '#d32f2f' }}
                    >
                      <DeleteOutlineIcon />
                    </IconButton>
                  </Stack>
                  <Box sx={{ p: { xs: 1.5, md: 2 } }}>
                    <Grid container spacing={1.5}>
                      <Grid size={{ xs: 12, md: isSwissFormat(draft.format) ? 6 : 8 }}>
                        <RequiredField
                          fieldId={`tournament-section-${section.id}-name`}
                          label="Name"
                          autoComplete="off"
                          message={sectionProblems[section.id]?.name}
                          value={section.name}
                          onChange={(event) => updateSection(section.id, { name: event.target.value })}
                        />
                      </Grid>
                      {isSwissFormat(draft.format) && (
                        <Grid size={{ xs: 6, md: 3 }}>
                          <RequiredField
                            fieldId={`tournament-section-${section.id}-rounds`}
                            label="Rounds"
                            type="number"
                            autoComplete="off"
                            message={sectionProblems[section.id]?.rounds}
                            value={section.rounds || ''}
                            onChange={(event) => updateSection(section.id, { rounds: Number(event.target.value) })}
                            slotProps={{ htmlInput: { min: 1 } }}
                          />
                        </Grid>
                      )}
                      <Grid size={{ xs: isSwissFormat(draft.format) ? 6 : 12, md: isSwissFormat(draft.format) ? 3 : 4 }}>
                        <RequiredField
                          fieldId={`tournament-section-${section.id}-capacity`}
                          label="Players"
                          type="number"
                          autoComplete="off"
                          message={sectionProblems[section.id]?.capacity}
                          value={section.capacity || ''}
                          onChange={(event) => updateSection(section.id, { capacity: Number(event.target.value) })}
                        />
                      </Grid>
                    </Grid>
                    <TimeControlPicker
                      fieldId={`tournament-section-${section.id}-timeControl`}
                      value={{
                        timeMinutes: section.timeMinutes || 0,
                        timeSeconds: section.timeSeconds || 0,
                        incrementSeconds: section.incrementSeconds || 0,
                        timeDays: section.timeDays || 0,
                      }}
                      message={sectionProblems[section.id]?.timeControl}
                      onChange={(clock) => updateSection(section.id, clock)}
                    />
                    <Typography sx={{ mt: 2.25, mb: 1, fontSize: 12, fontWeight: 800, letterSpacing: 0.6, textTransform: 'uppercase', color: '#637381' }}>
                      Entry fees
                    </Typography>
                    <Stack id={`tournament-section-${section.id}-entries`} spacing={1}>
                      <FieldRequirement text={sectionProblems[section.id]?.entries} />
                      {ENTRY_FEE_FORM.map((entry) => {
                        const priced = withEntryFees(section);
                        const enabled = Boolean(priced[entry.enabled]);
                        return (
                          <Box
                            key={entry.key}
                            sx={{
                              px: 1.25,
                              py: enabled ? 1.25 : 0.25,
                              borderRadius: 1.5,
                              border: '1px solid',
                              borderColor: enabled ? '#175195' : '#DFE3E8',
                              bgcolor: enabled ? '#f7fafd' : '#fff',
                            }}
                          >
                            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ alignItems: { md: 'flex-start' } }}>
                              <FormControlLabel
                                sx={{ m: 0, minWidth: { md: 180 }, flexShrink: 0, height: { md: 40 } }}
                                control={
                                  <Checkbox
                                    checked={enabled}
                                    onChange={(event) => {
                                      const on = event.target.checked;
                                      const change: Partial<TournamentSection> = { [entry.enabled]: on };
                                      if (!on) {
                                        change[entry.deadline] = '';
                                        change[entry.time] = '';
                                      }
                                      updateSection(section.id, change);
                                    }}
                                    sx={{ color: '#175195', '&.Mui-checked': { color: '#175195' } }}
                                  />
                                }
                                label={<Typography sx={{ fontWeight: 800, color: '#12325f' }}>{entry.label}</Typography>}
                              />
                              {enabled && (
                                <Grid container spacing={1.5} sx={{ flex: 1 }}>
                                  <Grid size={{ xs: 12, md: 4 }}>
                                    <RequiredField
                                      fieldId={`tournament-section-${section.id}-${entry.fee}`}
                                      label="Fee"
                                      type="number"
                                      autoComplete="off"
                                      message={sectionProblems[section.id]?.[entry.fee]}
                                      value={section[entry.fee] ?? ''}
                                      onChange={(event) => {
                                        const amount = event.target.value === '' ? null : Number(event.target.value);
                                        const patchFees: Partial<TournamentSection> = { [entry.fee]: amount };
                                        if (entry.fee === 'regularFee') patchFees.fee = amount;
                                        updateSection(section.id, patchFees);
                                      }}
                                      slotProps={{ htmlInput: { min: 0 }, input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } }}
                                    />
                                  </Grid>
                                  <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                                    <RequiredField
                                      fieldId={`tournament-section-${section.id}-${entry.deadline}`}
                                      label="Deadline"
                                      type="date"
                                      message={sectionProblems[section.id]?.[entry.deadline]}
                                      value={section[entry.deadline]}
                                      onChange={(event) => updateSection(section.id, { [entry.deadline]: event.target.value })}
                                      slotProps={{ inputLabel: { shrink: true } }}
                                    />
                                  </Grid>
                                  <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                                    <RequiredField
                                      fieldId={`tournament-section-${section.id}-${entry.time}`}
                                      label="Time"
                                      type="time"
                                      autoComplete="off"
                                      message={sectionProblems[section.id]?.[entry.time]}
                                      value={section[entry.time] || ''}
                                      onChange={(event) => updateSection(section.id, { [entry.time]: event.target.value })}
                                      slotProps={{ inputLabel: { shrink: true } }}
                                    />
                                  </Grid>
                                </Grid>
                              )}
                            </Stack>
                          </Box>
                        );
                      })}
                    </Stack>
                  </Box>
                </Box>
              ))}
              <Button
                fullWidth
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={() =>
                  patch({
                    sections: [...draft.sections, blankSection()],
                  })
                }
                sx={{
                  py: 1.25,
                  borderStyle: 'dashed',
                  textTransform: 'none',
                  fontWeight: 700,
                  borderColor: '#175195',
                  color: '#175195',
                  bgcolor: '#fff',
                }}
              >
                Add section
              </Button>
            </Stack>
          </Box>
          )}

          <Divider />

          {error && <Alert severity="error" sx={{ mx: { xs: 2, md: 3 }, mt: 2 }}>{error}</Alert>}

          <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'flex-end', px: { xs: 2, md: 3 }, py: 2 }}>
            {step === 1 && (
              <Button
                color="inherit"
                startIcon={<ArrowBackIcon />}
                onClick={() => goToStep(0)}
                sx={{ textTransform: 'none', fontWeight: 700, mr: 'auto' }}
              >
                Back
              </Button>
            )}
            {embedded && (
              <Button color="inherit" onClick={() => { setShowForm(false); setStep(0); }} sx={{ textTransform: 'none', fontWeight: 700 }}>
                Cancel
              </Button>
            )}
            {step === 0 ? (
              <Button
                variant="contained"
                onClick={() => goToStep(1)}
                sx={{ textTransform: 'none', fontWeight: 700, bgcolor: '#175195', '&:hover': { bgcolor: '#124578' } }}
              >
                Next
              </Button>
            ) : (
              <Button variant="contained" onClick={save} sx={registerButtonSx}>
                      {editingId ? 'Save changes' : 'Save tournament'}
              </Button>
            )}
          </Stack>
        </Card>

        {editingId && (
          <Box sx={{ mt: 4 }}>
            <Typography sx={{ fontWeight: 800, mb: 1 }}>Entries</Typography>
            {entries.length === 0 && <Typography sx={{ color: chessColors.muted }}>No registrations yet.</Typography>}
            <Stack spacing={1}>
              {entries.map((item) => (
                <Stack key={item.id} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Box sx={{ flex: 1 }}>
                    <Typography>
                      {item.lastName}, {item.firstName} · {item.sectionName}
                    </Typography>
                    <Typography variant="body2" sx={{ color: chessColors.muted }}>
                      {item.email} · {dayjs(item.createdAt).format('MMM D, YYYY')}
                    </Typography>
                  </Box>
                  <Button size="small" color="error" onClick={() => removeRegistration(item.id)}>
                    Remove
                  </Button>
                </Stack>
              ))}
            </Stack>
          </Box>
        )}

        {!embedded && chess.messages.length > 0 && (
          <Box sx={{ mt: 4 }}>
            <Typography sx={{ fontWeight: 800, mb: 1 }}>Contact messages</Typography>
            <Stack spacing={1.5}>
              {chess.messages.map((item) => (
                <Box key={item.id}>
                  <Typography sx={{ fontWeight: 700 }}>
                    {item.name} · {item.email}
                  </Typography>
                  <Typography variant="body2" sx={{ color: chessColors.muted }}>
                    {dayjs(item.createdAt).format('MMM D, YYYY h:mm A')}
                  </Typography>
                  <Typography>{item.message}</Typography>
                </Box>
              ))}
            </Stack>
          </Box>
        )}

        {!embedded && <Button
          sx={{ mt: 4 }}
          color="inherit"
          onClick={() => {
            if (!window.confirm('Replace tournaments and entries with the sample events?')) return;
            restoreSampleEvents();
            startNew();
            setNotice('Sample events restored.');
          }}
        >
          Restore sample events
        </Button>}
        <DeleteTournamentDialog tournament={pendingDelete} onClose={() => setPendingDelete(null)} onConfirm={remove} />
      </Container>
  );

  if (embedded) {
    return <DashboardContent maxWidth="lg">{page}</DashboardContent>;
  }

  return <SiteShell>{page}</SiteShell>;
}
