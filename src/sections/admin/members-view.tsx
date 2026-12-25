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
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import EventRepeatOutlinedIcon from '@mui/icons-material/EventRepeatOutlined';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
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

import { PlayerAchievementsDialog } from './player-achievements-dialog';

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
    const [selectedPlayer, setSelectedPlayer] = useState<{ id: number; name: string } | null>(null);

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
                  sub: '$5.99 / month subscribers',
                  color: BRAND_BLUE,
                  icon: <EventRepeatOutlinedIcon sx={{ fontSize: 22 }} />,
              },
              {
                  label: 'Annual Plan',
                  value: String(summary?.annualCount ?? 0),
                  sub: '$53.88 / year subscribers',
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
                                bgcolor: 'background.paper',
                                borderRadius: 2,
                                '& .MuiOutlinedInput-notchedOutline': {
                                    borderColor: 'divider',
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

                            <Tooltip title="Refresh list">
                                <IconButton
                                    size="small"
                                    onClick={() => void loadMembers()}
                                    sx={{
                                        border: '1px solid var(--palette-divider)',
                                        bgcolor: 'background.paper',
                                        color: 'primary.main',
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
                                    <Typography sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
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
                                        <TableRow sx={{ bgcolor: 'background.neutral' }}>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>User</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Phone</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Chess.com</TableCell>
                                            {isPro ? (
                                                <>
                                                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                                        Subscription
                                                    </TableCell>
                                                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                                        Renews / Expires
                                                    </TableCell>
                                                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                                        Cancel Reason
                                                    </TableCell>
                                                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                                        Total Paid
                                                    </TableCell>
                                                </>
                                            ) : (
                                                <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Plan</TableCell>
                                            )}
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Status</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Joined</TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                                Achievements
                                            </TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {members.map((member) => {
                                            const isAnnual = member.billingInterval?.toUpperCase() === 'ANNUAL';
                                            const ach = member.achievements;
                                            return (
                                                <TableRow
                                                    key={member.id}
                                                    hover
                                                    onClick={() =>
                                                        setSelectedPlayer({
                                                            id: member.id,
                                                            name: member.fullName || member.email,
                                                        })
                                                    }
                                                    sx={{ cursor: 'pointer' }}
                                                >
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
                                                                    sx={{ fontWeight: 700, color: 'text.primary' }}
                                                                >
                                                                    {member.fullName || '—'}
                                                                </Typography>
                                                                <Typography
                                                                    variant="caption"
                                                                    noWrap
                                                                    sx={{ color: 'text.secondary', display: 'block' }}
                                                                >
                                                                    {member.email}
                                                                </Typography>
                                                            </Box>
                                                        </Stack>
                                                    </TableCell>

                                                    <TableCell>
                                                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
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
                                                                    bgcolor: 'background.neutral',
                                                                    color: 'text.primary',
                                                                }}
                                                            />
                                                        ) : (
                                                            <Typography variant="caption" sx={{ color: 'text.disabled' }}>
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
                                                                            bgcolor: alpha(PRO_ORANGE, 0.14),
                                                                            color: PRO_ORANGE,
                                                                            border: `1px solid ${alpha(PRO_ORANGE, 0.35)}`,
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
                                                                                ? alpha('#7c3aed', 0.16)
                                                                                : alpha('#38bdf8', 0.14),
                                                                            color: isAnnual ? '#a78bfa' : '#38bdf8',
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
                                                                                bgcolor: alpha('#f59e0b', 0.16),
                                                                                color: '#f59e0b',
                                                                                border: `1px solid ${alpha('#f59e0b', 0.4)}`,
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
                                                                            ? '#f59e0b'
                                                                            : 'text.secondary',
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
                                                                                bgcolor: alpha('#f59e0b', 0.14),
                                                                                border: `1px solid ${alpha('#f59e0b', 0.35)}`,
                                                                                color: '#d97706',
                                                                                fontWeight: 600,
                                                                            }}
                                                                        >
                                                                            {member.subscriptionCancelReason}
                                                                        </Typography>
                                                                    </Tooltip>
                                                                ) : member.subscriptionCancelAtPeriodEnd ? (
                                                                    <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                                                                        No reason provided
                                                                    </Typography>
                                                                ) : (
                                                                    <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                                                                        —
                                                                    </Typography>
                                                                )}
                                                            </TableCell>

                                                            <TableCell>
                                                                <Typography
                                                                    variant="subtitle2"
                                                                    sx={{ fontWeight: 800, color: 'text.primary' }}
                                                                >
                                                                    {formatMoney(member.totalPaidUsd)}
                                                                </Typography>
                                                                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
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
                                                                    bgcolor: 'background.neutral',
                                                                    color: 'text.secondary',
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
                                                                            color: '#d97706',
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
                                                                    ? alpha(SUCCESS_GREEN, 0.14)
                                                                    : alpha('#dc2626', 0.14),
                                                                color: member.active ? '#10b981' : '#f87171',
                                                            }}
                                                        />
                                                    </TableCell>

                                                    <TableCell>
                                                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                                            {formatDate(member.dateCreated)}
                                                        </Typography>
                                                    </TableCell>

                                                    <TableCell align="right">
                                                        <Stack
                                                            direction="row"
                                                            spacing={0.75}
                                                            justifyContent="flex-end"
                                                            alignItems="center"
                                                            flexWrap="wrap"
                                                            useFlexGap
                                                        >
                                                            {ach && (
                                                                <Tooltip
                                                                    title={`${ach.courseLessonsCompleted} lessons · ${ach.puzzlesSolved} puzzles (Elo ${ach.puzzleRating}) · ${ach.learnStagesCompleted} learn stages`}
                                                                    arrow
                                                                >
                                                                    <Stack direction="row" spacing={0.5} alignItems="center">
                                                                        <Chip
                                                                            size="small"
                                                                            icon={
                                                                                <EmojiEventsOutlinedIcon
                                                                                    sx={{
                                                                                        fontSize: '14px !important',
                                                                                        color: '#f59e0b !important',
                                                                                    }}
                                                                                />
                                                                            }
                                                                            label={`${ach.badgesUnlocked}/${ach.badgesTotal}`}
                                                                            sx={{
                                                                                height: 22,
                                                                                fontWeight: 800,
                                                                                fontSize: '0.68rem',
                                                                                bgcolor: alpha('#f59e0b', 0.14),
                                                                                color: '#f59e0b',
                                                                            }}
                                                                        />
                                                                        {ach.currentStreak > 0 && (
                                                                            <Chip
                                                                                size="small"
                                                                                icon={
                                                                                    <LocalFireDepartmentRoundedIcon
                                                                                        sx={{
                                                                                            fontSize: '14px !important',
                                                                                            color: '#f97316 !important',
                                                                                        }}
                                                                                    />
                                                                                }
                                                                                label={`${ach.currentStreak}d`}
                                                                                sx={{
                                                                                    height: 22,
                                                                                    fontWeight: 800,
                                                                                    fontSize: '0.68rem',
                                                                                    bgcolor: alpha('#f97316', 0.14),
                                                                                    color: '#f97316',
                                                                                }}
                                                                            />
                                                                        )}
                                                                    </Stack>
                                                                </Tooltip>
                                                            )}
                                                            <Button
                                                                size="small"
                                                                variant="outlined"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setSelectedPlayer({
                                                                        id: member.id,
                                                                        name: member.fullName || member.email,
                                                                    });
                                                                }}
                                                                sx={{
                                                                    minWidth: 0,
                                                                    px: 1.25,
                                                                    py: 0.3,
                                                                    borderRadius: 1.75,
                                                                    textTransform: 'none',
                                                                    fontWeight: 700,
                                                                    fontSize: '0.72rem',
                                                                    borderColor: 'divider',
                                                                    color: 'text.primary',
                                                                }}
                                                            >
                                                                View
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

            <PlayerAchievementsDialog
                playerId={selectedPlayer?.id ?? null}
                playerName={selectedPlayer?.name}
                onClose={() => setSelectedPlayer(null)}
            />
        </DashboardContent>
    );
}
