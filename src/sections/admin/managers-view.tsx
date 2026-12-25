import { useState, useEffect, useCallback, type FormEvent } from 'react';
import dayjs from 'dayjs';
import { toast } from 'react-toastify';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import OutlinedInput from '@mui/material/OutlinedInput';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import CloseIcon from '@mui/icons-material/Close';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import PersonAddAlt1OutlinedIcon from '@mui/icons-material/PersonAddAlt1Outlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SearchIcon from '@mui/icons-material/Search';

import {
    getAdminManagers,
    createAdminManager,
    type AdminManagerItem,
    updateAdminManagerStatus,
    type AdminManagersResponse,
} from 'src/api/admin';
import { Scrollbar } from 'src/components/scrollbar';
import { DashboardContent } from 'src/layouts/dashboard';

const BRAND_BLUE = '#175195';
const SUCCESS_GREEN = '#059669';
const DANGER_RED = '#dc2626';

type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

function formatDate(ts: number | null | undefined): string {
    if (!ts) return '—';
    return dayjs(ts).format('MMM D, YYYY');
}

function formatDateTime(ts: number | null | undefined): string {
    if (!ts) return '—';
    return dayjs(ts).format('MMM D, YYYY · h:mm A');
}

function initialsOf(name: string): string {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return (name || 'MG').slice(0, 2).toUpperCase();
}

export function AdminManagersView() {
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
    const [searchInput, setSearchInput] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [data, setData] = useState<AdminManagersResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [updatingId, setUpdatingId] = useState<number | null>(null);

    // Create Manager Modal State
    const [createOpen, setCreateOpen] = useState(false);
    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState('');
    const [form, setForm] = useState({
        firstName: '',
        lastName: '',
        email: '',
        phoneNumber: '',
        password: '',
    });

    useEffect(() => {
        const timer = window.setTimeout(() => setSearchQuery(searchInput.trim()), 320);
        return () => window.clearTimeout(timer);
    }, [searchInput]);

    const loadManagers = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const response = await getAdminManagers({
                search: searchQuery || undefined,
                status: statusFilter,
            });
            setData(response);
        } catch (err) {
            console.error('Failed to load managers:', err);
            setError('Could not load managers. Please try again.');
        } finally {
            setLoading(false);
        }
    }, [searchQuery, statusFilter]);

    useEffect(() => {
        void loadManagers();
    }, [loadManagers]);

    const handleToggleStatus = async (manager: AdminManagerItem, nextActive: boolean) => {
        setUpdatingId(manager.id);
        try {
            await updateAdminManagerStatus(manager.id, nextActive);
            toast.success(
                `${manager.fullName || manager.email} is now ${nextActive ? 'Active' : 'Inactive'}.`
            );
            await loadManagers();
        } catch (err: unknown) {
            const message =
                err && typeof err === 'object' && 'response' in err
                    ? (err as { response?: { data?: { message?: string } } }).response?.data
                          ?.message
                    : undefined;
            toast.error(message || 'Failed to update manager status.');
        } finally {
            setUpdatingId(null);
        }
    };

    const handleCreateManager = async (e: FormEvent) => {
        e.preventDefault();
        setCreateError('');
        if (
            !form.firstName.trim() ||
            !form.lastName.trim() ||
            !form.email.trim() ||
            form.password.trim().length < 6
        ) {
            setCreateError(
                'First name, last name, email, and a password of at least 6 characters are required.'
            );
            return;
        }

        setCreating(true);
        try {
            const created = await createAdminManager({
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                email: form.email.trim(),
                phoneNumber: form.phoneNumber.trim() || undefined,
                password: form.password.trim(),
            });
            toast.success(`Manager ${created.fullName} created.`);
            setCreateOpen(false);
            setForm({ firstName: '', lastName: '', email: '', phoneNumber: '', password: '' });
            await loadManagers();
        } catch (err: unknown) {
            const message =
                err && typeof err === 'object' && 'response' in err
                    ? (err as { response?: { data?: { message?: string } } }).response?.data
                          ?.message
                    : undefined;
            setCreateError(message || 'Could not create manager account.');
        } finally {
            setCreating(false);
        }
    };

    const summary = data?.summary;
    const managers = data?.managers ?? [];

    const kpiCards = [
        {
            label: 'Total Managers',
            value: String(summary?.total ?? 0),
            sub: 'Accounts with Manager role',
            color: BRAND_BLUE,
            icon: <ManageAccountsOutlinedIcon sx={{ fontSize: 22 }} />,
        },
        {
            label: 'Active Managers',
            value: String(summary?.active ?? 0),
            sub: 'Can sign in and view Orders & Users',
            color: SUCCESS_GREEN,
            icon: <CheckCircleOutlineRoundedIcon sx={{ fontSize: 22 }} />,
        },
        {
            label: 'Inactive Managers',
            value: String(summary?.inactive ?? 0),
            sub: 'Blocked from signing in & API access',
            color: DANGER_RED,
            icon: <BlockOutlinedIcon sx={{ fontSize: 22 }} />,
        },
    ];

    return (
        <DashboardContent maxWidth="xl" sx={{ mb: 4 }}>
            <Stack spacing={3}>
                {/* Summary KPI Grid */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                            xs: '1fr',
                            sm: 'repeat(auto-fit, minmax(210px, 1fr))',
                        },
                        gap: 2,
                    }}
                >
                    {kpiCards.map((card) => (
                        <Card
                            key={card.label}
                            sx={{
                                p: 2.5,
                                borderRadius: 3,
                                border: `1px solid ${alpha(BRAND_BLUE, 0.1)}`,
                                boxShadow: `0 4px 20px ${alpha(BRAND_BLUE, 0.05)}`,
                            }}
                        >
                            <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={1.5}>
                                <Box sx={{ minWidth: 0 }}>
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            fontWeight: 700,
                                            color: 'text.secondary',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em',
                                        }}
                                    >
                                        {card.label}
                                    </Typography>
                                    <Typography
                                        variant="h4"
                                        sx={{
                                            fontWeight: 800,
                                            color: 'text.primary',
                                            mt: 0.5,
                                            letterSpacing: '-0.02em',
                                        }}
                                    >
                                        {card.value}
                                    </Typography>
                                    <Typography
                                        variant="caption"
                                        sx={{ color: 'text.secondary', display: 'block', mt: 0.5 }}
                                    >
                                        {card.sub}
                                    </Typography>
                                </Box>
                                <Box
                                    sx={{
                                        width: 42,
                                        height: 42,
                                        borderRadius: 2.5,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        bgcolor: alpha(card.color, 0.1),
                                        color: card.color,
                                        flexShrink: 0,
                                    }}
                                >
                                    {card.icon}
                                </Box>
                            </Stack>
                        </Card>
                    ))}
                </Box>

                {error && (
                    <Alert severity="error" sx={{ borderRadius: 2.5 }}>
                        {error}
                    </Alert>
                )}

                {/* Managers Table Card */}
                <Card
                    sx={{
                        borderRadius: 3,
                        border: `1px solid ${alpha(BRAND_BLUE, 0.12)}`,
                        boxShadow: `0 4px 24px ${alpha(BRAND_BLUE, 0.06)}`,
                        overflow: 'hidden',
                    }}
                >
                    <Box
                        sx={{
                            px: { xs: 2, md: 2.5 },
                            py: 2,
                            display: 'flex',
                            flexDirection: { xs: 'column', md: 'row' },
                            alignItems: { md: 'center' },
                            justifyContent: 'space-between',
                            gap: 1.5,
                            borderBottom: `1px solid ${alpha(BRAND_BLUE, 0.08)}`,
                            bgcolor: alpha(BRAND_BLUE, 0.02),
                        }}
                    >
                        <OutlinedInput
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder="Search manager by name, email, or phone…"
                            size="small"
                            startAdornment={
                                <InputAdornment position="start">
                                    <SearchIcon sx={{ color: alpha(BRAND_BLUE, 0.55), fontSize: 20 }} />
                                </InputAdornment>
                            }
                            endAdornment={
                                searchInput ? (
                                    <InputAdornment position="end">
                                        <IconButton
                                            size="small"
                                            onClick={() => setSearchInput('')}
                                            aria-label="Clear search"
                                        >
                                            <CloseIcon sx={{ fontSize: 16 }} />
                                        </IconButton>
                                    </InputAdornment>
                                ) : null
                            }
                            sx={{
                                width: '100%',
                                maxWidth: { md: 360 },
                                bgcolor: 'background.paper',
                                borderRadius: 2,
                                '& .MuiOutlinedInput-notchedOutline': {
                                    borderColor: 'divider',
                                },
                            }}
                        />

                        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                            {(
                                [
                                    { value: 'ALL', label: 'All' },
                                    { value: 'ACTIVE', label: 'Active' },
                                    { value: 'INACTIVE', label: 'Inactive' },
                                ] as const
                            ).map((option) => {
                                const selected = statusFilter === option.value;
                                return (
                                    <Button
                                        key={option.value}
                                        size="small"
                                        onClick={() => setStatusFilter(option.value)}
                                        sx={{
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            fontSize: '0.82rem',
                                            borderRadius: 50,
                                            px: 1.75,
                                            py: 0.5,
                                            bgcolor: selected ? BRAND_BLUE : 'background.paper',
                                            color: selected ? '#ffffff' : 'text.primary',
                                            border: `1px solid ${selected ? BRAND_BLUE : 'var(--palette-divider)'}`,
                                            '&:hover': {
                                                bgcolor: selected ? '#124578' : alpha(BRAND_BLUE, 0.06),
                                            },
                                        }}
                                    >
                                        {option.label}
                                    </Button>
                                );
                            })}

                            <Tooltip title="Refresh managers">
                                <IconButton
                                    size="small"
                                    onClick={() => void loadManagers()}
                                    sx={{
                                        border: '1px solid var(--palette-divider)',
                                        bgcolor: 'background.paper',
                                        color: 'primary.main',
                                    }}
                                >
                                    <RefreshRoundedIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>

                            <Button
                                variant="contained"
                                size="small"
                                startIcon={<PersonAddAlt1OutlinedIcon />}
                                onClick={() => {
                                    setCreateError('');
                                    setCreateOpen(true);
                                }}
                                sx={{
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    borderRadius: 2,
                                    px: 2,
                                    py: 0.75,
                                    bgcolor: BRAND_BLUE,
                                    '&:hover': { bgcolor: '#124578' },
                                }}
                            >
                                Add Manager
                            </Button>
                        </Stack>
                    </Box>

                    <Scrollbar>
                        <TableContainer sx={{ overflow: 'unset' }}>
                            {loading ? (
                                <Box sx={{ py: 9, display: 'flex', justifyContent: 'center' }}>
                                    <CircularProgress sx={{ color: BRAND_BLUE }} />
                                </Box>
                            ) : managers.length === 0 ? (
                                <Box sx={{ py: 10, px: 3, textAlign: 'center' }}>
                                    <ManageAccountsOutlinedIcon
                                        sx={{ fontSize: 48, color: alpha(BRAND_BLUE, 0.25), mb: 1.5 }}
                                    />
                                    <Typography sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
                                        {searchQuery || statusFilter !== 'ALL'
                                            ? 'No managers match your filter'
                                            : 'No managers yet'}
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                                        Add a manager account to grant read access to Orders, Pro Users, and Free Users.
                                    </Typography>
                                    {!searchQuery && statusFilter === 'ALL' && (
                                        <Button
                                            variant="contained"
                                            size="small"
                                            startIcon={<PersonAddAlt1OutlinedIcon />}
                                            onClick={() => setCreateOpen(true)}
                                            sx={{
                                                textTransform: 'none',
                                                fontWeight: 700,
                                                borderRadius: 2,
                                                bgcolor: BRAND_BLUE,
                                            }}
                                        >
                                            Add Manager
                                        </Button>
                                    )}
                                </Box>
                            ) : (
                                <Table sx={{ minWidth: 860 }}>
                                    <TableHead>
                                        <TableRow sx={{ bgcolor: 'background.neutral' }}>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Manager</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Phone</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Status</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Joined</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Last Activity</TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                                Active / Inactive
                                            </TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {managers.map((manager) => {
                                            const busy = updatingId === manager.id;
                                            return (
                                                <TableRow key={manager.id} hover>
                                                    <TableCell>
                                                        <Stack direction="row" alignItems="center" spacing={1.5}>
                                                            <Avatar
                                                                sx={{
                                                                    width: 34,
                                                                    height: 34,
                                                                    fontSize: '0.78rem',
                                                                    fontWeight: 800,
                                                                    bgcolor: manager.active
                                                                        ? alpha(BRAND_BLUE, 0.16)
                                                                        : 'background.neutral',
                                                                    color: manager.active ? '#38bdf8' : 'text.secondary',
                                                                }}
                                                            >
                                                                {initialsOf(manager.fullName || manager.email)}
                                                            </Avatar>
                                                            <Box sx={{ minWidth: 0 }}>
                                                                <Typography
                                                                    variant="subtitle2"
                                                                    noWrap
                                                                    sx={{ fontWeight: 700, color: 'text.primary' }}
                                                                >
                                                                    {manager.fullName || '—'}
                                                                </Typography>
                                                                <Typography
                                                                    variant="caption"
                                                                    noWrap
                                                                    sx={{ color: 'text.secondary', display: 'block' }}
                                                                >
                                                                    {manager.email}
                                                                </Typography>
                                                            </Box>
                                                        </Stack>
                                                    </TableCell>

                                                    <TableCell>
                                                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                                            {manager.phoneNumber || '—'}
                                                        </Typography>
                                                    </TableCell>

                                                    <TableCell>
                                                        <Chip
                                                            size="small"
                                                            label={manager.active ? 'Active' : 'Inactive'}
                                                            sx={{
                                                                height: 24,
                                                                fontWeight: 800,
                                                                fontSize: '0.72rem',
                                                                bgcolor: manager.active
                                                                    ? alpha(SUCCESS_GREEN, 0.14)
                                                                    : alpha(DANGER_RED, 0.14),
                                                                color: manager.active ? '#10b981' : '#f87171',
                                                            }}
                                                        />
                                                    </TableCell>

                                                    <TableCell>
                                                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                                            {formatDate(manager.dateCreated)}
                                                        </Typography>
                                                    </TableCell>

                                                    <TableCell>
                                                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                                            {formatDateTime(manager.lastActivity)}
                                                        </Typography>
                                                    </TableCell>

                                                    <TableCell align="right">
                                                        <Stack
                                                            direction="row"
                                                            spacing={1}
                                                            justifyContent="flex-end"
                                                            alignItems="center"
                                                        >
                                                            <Switch
                                                                checked={manager.active}
                                                                disabled={busy}
                                                                color="success"
                                                                onChange={(_, checked) =>
                                                                    void handleToggleStatus(manager, checked)
                                                                }
                                                                inputProps={{
                                                                    'aria-label': `Toggle ${manager.fullName || manager.email} active status`,
                                                                }}
                                                            />
                                                            <Button
                                                                size="small"
                                                                variant="outlined"
                                                                disabled={busy}
                                                                onClick={() =>
                                                                    void handleToggleStatus(manager, !manager.active)
                                                                }
                                                                sx={{
                                                                    textTransform: 'none',
                                                                    fontWeight: 700,
                                                                    borderRadius: 2,
                                                                    minWidth: 100,
                                                                    borderColor: manager.active
                                                                        ? alpha(DANGER_RED, 0.4)
                                                                        : alpha(SUCCESS_GREEN, 0.45),
                                                                    color: manager.active ? DANGER_RED : SUCCESS_GREEN,
                                                                    '&:hover': {
                                                                        borderColor: manager.active
                                                                            ? DANGER_RED
                                                                            : SUCCESS_GREEN,
                                                                        bgcolor: manager.active
                                                                            ? alpha(DANGER_RED, 0.06)
                                                                            : alpha(SUCCESS_GREEN, 0.06),
                                                                    },
                                                                }}
                                                            >
                                                                {busy ? (
                                                                    <CircularProgress size={16} color="inherit" />
                                                                ) : manager.active ? (
                                                                    'Deactivate'
                                                                ) : (
                                                                    'Activate'
                                                                )}
                                                            </Button>
                                                        </Stack>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    </TableBody>
                                </Table>
                            )}
                        </TableContainer>
                    </Scrollbar>
                </Card>
            </Stack>

            {/* Add Manager Modal */}
            <Dialog
                open={createOpen}
                onClose={() => !creating && setCreateOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{ sx: { borderRadius: 3 } }}
            >
                <Box component="form" onSubmit={handleCreateManager}>
                    <DialogTitle sx={{ fontWeight: 800 }}>Add New Manager</DialogTitle>
                    <DialogContent>
                        <Stack spacing={2} sx={{ pt: 1 }}>
                            {createError && (
                                <Alert severity="error" sx={{ borderRadius: 2 }}>
                                    {createError}
                                </Alert>
                            )}
                            <Stack direction="row" spacing={1.5}>
                                <TextField
                                    fullWidth
                                    required
                                    label="First name"
                                    value={form.firstName}
                                    onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
                                />
                                <TextField
                                    fullWidth
                                    required
                                    label="Last name"
                                    value={form.lastName}
                                    onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
                                />
                            </Stack>
                            <TextField
                                fullWidth
                                required
                                type="email"
                                label="Email address"
                                value={form.email}
                                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                            />
                            <TextField
                                fullWidth
                                label="Phone number (optional)"
                                value={form.phoneNumber}
                                onChange={(e) => setForm((f) => ({ ...f, phoneNumber: e.target.value }))}
                            />
                            <TextField
                                fullWidth
                                required
                                type="password"
                                label="Temporary password"
                                helperText="Minimum 6 characters"
                                value={form.password}
                                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                            />
                        </Stack>
                    </DialogContent>
                    <DialogActions sx={{ px: 3, pb: 2.5 }}>
                        <Button
                            onClick={() => setCreateOpen(false)}
                            disabled={creating}
                            sx={{ textTransform: 'none', fontWeight: 700, color: 'text.secondary' }}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            variant="contained"
                            disabled={creating}
                            sx={{
                                textTransform: 'none',
                                fontWeight: 700,
                                borderRadius: 2,
                                bgcolor: BRAND_BLUE,
                                '&:hover': { bgcolor: '#124578' },
                            }}
                        >
                            {creating ? <CircularProgress size={18} color="inherit" /> : 'Create Manager'}
                        </Button>
                    </DialogActions>
                </Box>
            </Dialog>
        </DashboardContent>
    );
}
