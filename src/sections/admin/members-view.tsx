import { useState, useEffect, useCallback } from 'react';
import dayjs from 'dayjs';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import OutlinedInput from '@mui/material/OutlinedInput';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import AttachMoneyRoundedIcon from '@mui/icons-material/AttachMoneyRounded';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import CloseIcon from '@mui/icons-material/Close';
import EventRepeatOutlinedIcon from '@mui/icons-material/EventRepeatOutlined';
import PeopleOutlineOutlinedIcon from '@mui/icons-material/PeopleOutlineOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SearchIcon from '@mui/icons-material/Search';
import SportsEsportsOutlinedIcon from '@mui/icons-material/SportsEsportsOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined';

import {
    getAdminMembers,
    type AdminMembersResponse,
} from 'src/api/admin';
import { Scrollbar } from 'src/components/scrollbar';
import { DashboardContent } from 'src/layouts/dashboard';

const BRAND_BLUE = '#175195';
const SUCCESS_GREEN = '#059669';
const PRO_ORANGE = '#ea580c';

type IntervalFilter = 'ALL' | 'MONTHLY' | 'ANNUAL';

function formatMoney(amount: number | null | undefined): string {
    const val = typeof amount === 'number' ? amount : 0;
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(val);
}

function formatDate(ts: number | null | undefined): string {
    if (!ts) return '—';
    return dayjs(ts).format('MMM D, YYYY');
}

function initialsOf(name: string): string {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return (name || 'MC').slice(0, 2).toUpperCase();
}

export function AdminMembersView({ plan }: { plan: 'PRO' | 'FREE' }) {
    const isPro = plan === 'PRO';
    const [interval, setInterval] = useState<IntervalFilter>('ALL');
    const [searchInput, setSearchInput] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [data, setData] = useState<AdminMembersResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        setInterval('ALL');
        setSearchInput('');
        setSearchQuery('');
    }, [plan]);

    useEffect(() => {
        const timer = window.setTimeout(() => setSearchQuery(searchInput.trim()), 320);
        return () => window.clearTimeout(timer);
    }, [searchInput]);

    const loadMembers = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const response = await getAdminMembers({
                plan,
                search: searchQuery || undefined,
                interval: isPro ? interval : 'ALL',
            });
            setData(response);
        } catch (err) {
            console.error(`Failed to load ${plan} members:`, err);
            setError(`Could not load Mule Chess ${isPro ? 'Pro' : 'Free'} users. Please try again.`);
        } finally {
            setLoading(false);
        }
    }, [plan, isPro, searchQuery, interval]);

    useEffect(() => {
        void loadMembers();
    }, [loadMembers]);

    const summary = data?.summary;
    const members = data?.members ?? [];

    const kpiCards = isPro
        ? [
              {
                  label: 'Total Pro Users',
                  value: String(summary?.total ?? 0),
                  sub: `${summary?.activeCount ?? 0} active accounts`,
                  color: PRO_ORANGE,
                  icon: <WorkspacePremiumOutlinedIcon sx={{ fontSize: 22 }} />,
              },
              {
                  label: 'Monthly Plan',
                  value: String(summary?.monthlyCount ?? 0),
                  sub: '$7.99 / month subscribers',
                  color: BRAND_BLUE,
                  icon: <EventRepeatOutlinedIcon sx={{ fontSize: 22 }} />,
              },
              {
                  label: 'Annual Plan',
                  value: String(summary?.annualCount ?? 0),
                  sub: '$71.88 / year subscribers',
                  color: '#7c3aed',
                  icon: <CalendarMonthOutlinedIcon sx={{ fontSize: 22 }} />,
              },
              {
                  label: 'Total Paid by Pro Users',
                  value: formatMoney(summary?.totalPaidUsd ?? 0),
                  sub: `${summary?.chessComConnectedCount ?? 0} Chess.com linked`,
                  color: SUCCESS_GREEN,
                  icon: <AttachMoneyRoundedIcon sx={{ fontSize: 22 }} />,
              },
          ]
        : [
              {
                  label: 'Total Free Users',
                  value: String(summary?.total ?? 0),
                  sub: 'Registered Free plan players',
                  color: BRAND_BLUE,
                  icon: <PeopleOutlineOutlinedIcon sx={{ fontSize: 22 }} />,
              },
              {
                  label: 'Active Accounts',
                  value: String(summary?.activeCount ?? 0),
                  sub: `${Math.max(0, (summary?.total ?? 0) - (summary?.activeCount ?? 0))} inactive`,
                  color: SUCCESS_GREEN,
                  icon: <VerifiedUserOutlinedIcon sx={{ fontSize: 22 }} />,
              },
              {
                  label: 'Chess.com Connected',
                  value: String(summary?.chessComConnectedCount ?? 0),
                  sub: 'Players with linked Chess.com profiles',
                  color: '#0284c7',
                  icon: <SportsEsportsOutlinedIcon sx={{ fontSize: 22 }} />,
              },
          ];

    return (
        <DashboardContent maxWidth="xl" sx={{ mb: 4 }}>
            <Stack spacing={3}>
                {/* KPI Cards */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                            xs: '1fr',
                            sm: 'repeat(2, 1fr)',
                            lg: isPro ? 'repeat(4, 1fr)' : 'repeat(3, 1fr)',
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
                                            color: '#64748b',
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
                                            color: '#0f172a',
                                            mt: 0.5,
                                            letterSpacing: '-0.02em',
                                        }}
                                    >
                                        {card.value}
                                    </Typography>
                                    <Typography
                                        variant="caption"
                                        sx={{ color: '#64748b', display: 'block', mt: 0.5 }}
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

                {/* Members Table Card */}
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
                            placeholder="Search by name, email, or Chess.com username…"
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
                                maxWidth: { md: 400 },
                                bgcolor: '#ffffff',
                                borderRadius: 2,
                                '& .MuiOutlinedInput-notchedOutline': {
                                    borderColor: alpha(BRAND_BLUE, 0.2),
                                },
                            }}
                        />

                        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                            {isPro &&
                                (
                                    [
                                        { value: 'ALL', label: 'All Pro' },
                                        { value: 'MONTHLY', label: 'Monthly' },
                                        { value: 'ANNUAL', label: 'Annual' },
                                    ] as const
                                ).map((option) => {
                                    const selected = interval === option.value;
                                    return (
                                        <Button
                                            key={option.value}
                                            size="small"
                                            onClick={() => setInterval(option.value)}
                                            sx={{
                                                textTransform: 'none',
                                                fontWeight: 700,
                                                fontSize: '0.82rem',
                                                borderRadius: 50,
                                                px: 1.75,
                                                py: 0.5,
                                                bgcolor: selected ? BRAND_BLUE : '#ffffff',
                                                color: selected ? '#ffffff' : '#334155',
                                                border: `1px solid ${selected ? BRAND_BLUE : alpha(BRAND_BLUE, 0.2)}`,
                                                '&:hover': {
                                                    bgcolor: selected ? '#124578' : alpha(BRAND_BLUE, 0.06),
                                                },
                                            }}
                                        >
                                            {option.label}
                                        </Button>
                                    );
                                })}

                            <Tooltip title="Refresh list">
                                <IconButton
                                    size="small"
                                    onClick={() => void loadMembers()}
                                    sx={{
                                        border: `1px solid ${alpha(BRAND_BLUE, 0.2)}`,
                                        bgcolor: '#ffffff',
                                        color: BRAND_BLUE,
                                    }}
                                >
                                    <RefreshRoundedIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        </Stack>
                    </Box>

                    <Scrollbar>
                        <TableContainer sx={{ overflow: 'unset' }}>
                            {loading ? (
                                <Box sx={{ py: 9, display: 'flex', justifyContent: 'center' }}>
                                    <CircularProgress sx={{ color: BRAND_BLUE }} />
                                </Box>
                            ) : members.length === 0 ? (
                                <Box sx={{ py: 10, px: 3, textAlign: 'center' }}>
                                    {isPro ? (
                                        <WorkspacePremiumOutlinedIcon
                                            sx={{ fontSize: 48, color: alpha(PRO_ORANGE, 0.3), mb: 1.5 }}
                                        />
                                    ) : (
                                        <PeopleOutlineOutlinedIcon
                                            sx={{ fontSize: 48, color: alpha(BRAND_BLUE, 0.25), mb: 1.5 }}
                                        />
                                    )}
                                    <Typography sx={{ fontWeight: 700, color: '#1e293b', mb: 0.5 }}>
                                        {searchQuery || (isPro && interval !== 'ALL')
                                            ? `No ${isPro ? 'Pro' : 'Free'} users match your filters`
                                            : `No Mule Chess ${isPro ? 'Pro' : 'Free'} users yet`}
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                        {isPro
                                            ? 'Players who subscribe to Mule Chess Pro (Monthly or Annual) will appear here.'
                                            : 'Registered users on the Free plan will appear here.'}
                                    </Typography>
                                </Box>
                            ) : (
                                <Table sx={{ minWidth: 920 }}>
                                    <TableHead>
                                        <TableRow sx={{ bgcolor: '#f8fafc' }}>
                                            <TableCell sx={{ fontWeight: 700, color: '#475569' }}>User</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: '#475569' }}>Phone</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: '#475569' }}>Chess.com</TableCell>
                                            {isPro ? (
                                                <>
                                                    <TableCell sx={{ fontWeight: 700, color: '#475569' }}>
                                                        Subscription
                                                    </TableCell>
                                                    <TableCell sx={{ fontWeight: 700, color: '#475569' }}>
                                                        Renews / Expires
                                                    </TableCell>
                                                    <TableCell sx={{ fontWeight: 700, color: '#475569' }}>
                                                        Cancel Reason
                                                    </TableCell>
                                                    <TableCell sx={{ fontWeight: 700, color: '#475569' }}>
                                                        Total Paid
                                                    </TableCell>
                                                </>
                                            ) : (
                                                <TableCell sx={{ fontWeight: 700, color: '#475569' }}>Plan</TableCell>
                                            )}
                                            <TableCell sx={{ fontWeight: 700, color: '#475569' }}>Status</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: '#475569' }}>Joined</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {members.map((member) => {
                                            const isAnnual = member.billingInterval?.toUpperCase() === 'ANNUAL';
                                            return (
                                                <TableRow key={member.id} hover>
                                                    <TableCell>
                                                        <Stack direction="row" alignItems="center" spacing={1.5}>
                                                            <Avatar
                                                                sx={{
                                                                    width: 34,
                                                                    height: 34,
                                                                    fontSize: '0.78rem',
                                                                    fontWeight: 800,
                                                                    bgcolor: isPro
                                                                        ? alpha(PRO_ORANGE, 0.14)
                                                                        : alpha(BRAND_BLUE, 0.12),
                                                                    color: isPro ? PRO_ORANGE : BRAND_BLUE,
                                                                }}
                                                            >
                                                                {initialsOf(member.fullName || member.email)}
                                                            </Avatar>
                                                            <Box sx={{ minWidth: 0 }}>
                                                                <Typography
                                                                    variant="subtitle2"
                                                                    noWrap
                                                                    sx={{ fontWeight: 700, color: '#0f172a' }}
                                                                >
                                                                    {member.fullName || '—'}
                                                                </Typography>
                                                                <Typography
                                                                    variant="caption"
                                                                    noWrap
                                                                    sx={{ color: '#64748b', display: 'block' }}
                                                                >
                                                                    {member.email}
                                                                </Typography>
                                                            </Box>
                                                        </Stack>
                                                    </TableCell>

                                                    <TableCell>
                                                        <Typography variant="body2" sx={{ color: '#334155' }}>
                                                            {member.phoneNumber || '—'}
                                                        </Typography>
                                                    </TableCell>

                                                    <TableCell>
                                                        {member.chessComUsername ? (
                                                            <Chip
                                                                size="small"
                                                                label={member.chessComUsername}
                                                                sx={{
                                                                    fontWeight: 700,
                                                                    bgcolor: '#f1f5f9',
                                                                    color: '#0f172a',
                                                                }}
                                                            />
                                                        ) : (
                                                            <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                                                                Not linked
                                                            </Typography>
                                                        )}
                                                    </TableCell>

                                                    {isPro ? (
                                                        <>
                                                            <TableCell>
                                                                <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
                                                                    <Chip
                                                                        size="small"
                                                                        label="PRO"
                                                                        sx={{
                                                                            height: 22,
                                                                            fontWeight: 800,
                                                                            fontSize: '0.68rem',
                                                                            bgcolor: '#fff7ed',
                                                                            color: PRO_ORANGE,
                                                                            border: '1px solid #fed7aa',
                                                                        }}
                                                                    />
                                                                    <Chip
                                                                        size="small"
                                                                        label={isAnnual ? 'Annual' : 'Monthly'}
                                                                        sx={{
                                                                            height: 24,
                                                                            fontWeight: 800,
                                                                            fontSize: '0.72rem',
                                                                            bgcolor: isAnnual
                                                                                ? alpha('#7c3aed', 0.12)
                                                                                : alpha(BRAND_BLUE, 0.1),
                                                                            color: isAnnual ? '#6d28d9' : BRAND_BLUE,
                                                                        }}
                                                                    />
                                                                    {member.subscriptionCancelAtPeriodEnd && (
                                                                        <Chip
                                                                            size="small"
                                                                            label="EXPIRING"
                                                                            sx={{
                                                                                height: 22,
                                                                                fontWeight: 800,
                                                                                fontSize: '0.66rem',
                                                                                bgcolor: '#fef3c7',
                                                                                color: '#b45309',
                                                                                border: '1px solid #fcd34d',
                                                                            }}
                                                                        />
                                                                    )}
                                                                </Stack>
                                                            </TableCell>

                                                            <TableCell>
                                                                <Typography
                                                                    variant="body2"
                                                                    sx={{
                                                                        color: member.subscriptionCancelAtPeriodEnd
                                                                            ? '#b45309'
                                                                            : '#334155',
                                                                        fontWeight: member.subscriptionCancelAtPeriodEnd
                                                                            ? 700
                                                                            : 400,
                                                                    }}
                                                                >
                                                                    {member.subscriptionCancelAtPeriodEnd
                                                                        ? `Expires ${formatDate(member.subscriptionRenewsAt)}`
                                                                        : formatDate(member.subscriptionRenewsAt)}
                                                                </Typography>
                                                            </TableCell>

                                                            <TableCell sx={{ maxWidth: 240 }}>
                                                                {member.subscriptionCancelReason ? (
                                                                    <Tooltip title={member.subscriptionCancelReason} arrow>
                                                                        <Typography
                                                                            variant="caption"
                                                                            noWrap
                                                                            sx={{
                                                                                display: 'inline-block',
                                                                                maxWidth: 220,
                                                                                px: 1,
                                                                                py: 0.35,
                                                                                borderRadius: 1.5,
                                                                                bgcolor: '#fffbeb',
                                                                                border: '1px solid #fde68a',
                                                                                color: '#92400e',
                                                                                fontWeight: 600,
                                                                            }}
                                                                        >
                                                                            {member.subscriptionCancelReason}
                                                                        </Typography>
                                                                    </Tooltip>
                                                                ) : member.subscriptionCancelAtPeriodEnd ? (
                                                                    <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                                                                        No reason provided
                                                                    </Typography>
                                                                ) : (
                                                                    <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                                                                        —
                                                                    </Typography>
                                                                )}
                                                            </TableCell>

                                                            <TableCell>
                                                                <Typography
                                                                    variant="subtitle2"
                                                                    sx={{ fontWeight: 800, color: '#0f172a' }}
                                                                >
                                                                    {formatMoney(member.totalPaidUsd)}
                                                                </Typography>
                                                                <Typography variant="caption" sx={{ color: '#64748b' }}>
                                                                    {member.orderCount}{' '}
                                                                    {member.orderCount === 1 ? 'order' : 'orders'}
                                                                    {member.lastOrderNumber
                                                                        ? ` · ${member.lastOrderNumber}`
                                                                        : ''}
                                                                </Typography>
                                                            </TableCell>
                                                        </>
                                                    ) : (
                                                        <TableCell>
                                                            <Chip
                                                                size="small"
                                                                label="FREE"
                                                                sx={{
                                                                    height: 24,
                                                                    fontWeight: 800,
                                                                    fontSize: '0.72rem',
                                                                    bgcolor: '#f1f5f9',
                                                                    color: '#475569',
                                                                }}
                                                            />
                                                            {member.subscriptionCancelReason && (
                                                                <Tooltip title={member.subscriptionCancelReason} arrow>
                                                                    <Typography
                                                                        variant="caption"
                                                                        noWrap
                                                                        sx={{
                                                                            display: 'block',
                                                                            mt: 0.4,
                                                                            maxWidth: 220,
                                                                            color: '#92400e',
                                                                            fontWeight: 600,
                                                                        }}
                                                                    >
                                                                        Canceled: {member.subscriptionCancelReason}
                                                                    </Typography>
                                                                </Tooltip>
                                                            )}
                                                        </TableCell>
                                                    )}

                                                    <TableCell>
                                                        <Chip
                                                            size="small"
                                                            label={member.active ? 'Active' : 'Inactive'}
                                                            sx={{
                                                                height: 24,
                                                                fontWeight: 700,
                                                                fontSize: '0.72rem',
                                                                bgcolor: member.active
                                                                    ? alpha(SUCCESS_GREEN, 0.12)
                                                                    : alpha('#dc2626', 0.1),
                                                                color: member.active ? SUCCESS_GREEN : '#dc2626',
                                                            }}
                                                        />
                                                    </TableCell>

                                                    <TableCell>
                                                        <Typography variant="body2" sx={{ color: '#334155' }}>
                                                            {formatDate(member.dateCreated)}
                                                        </Typography>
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
        </DashboardContent>
    );
}
