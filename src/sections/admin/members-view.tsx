import { useMemo, useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import { toast } from 'react-toastify';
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
import Switch from '@mui/material/Switch';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import AppleIcon from '@mui/icons-material/Apple';
import AttachMoneyRoundedIcon from '@mui/icons-material/AttachMoneyRounded';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import CloseIcon from '@mui/icons-material/Close';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import EventRepeatOutlinedIcon from '@mui/icons-material/EventRepeatOutlined';
import GoogleIcon from '@mui/icons-material/Google';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded';
import PeopleOutlineOutlinedIcon from '@mui/icons-material/PeopleOutlineOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SearchIcon from '@mui/icons-material/Search';
import SportsEsportsOutlinedIcon from '@mui/icons-material/SportsEsportsOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined';

import {
    getAdminMembers,
    type AdminMemberItem,
    updateAdminMemberStatus,
    type AdminMembersResponse,
} from 'src/api/admin';
import { Scrollbar } from 'src/components/scrollbar';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';

const BRAND_BLUE = '#175195';
const SUCCESS_GREEN = '#059669';
const PREMIUM_ORANGE = '#ea580c';
const DANGER_RED = '#dc2626';

type PlanFilter = 'ALL' | 'PRO' | 'FREE';
type IntervalFilter = 'ALL' | 'MONTHLY' | 'ANNUAL';
type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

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

function parsePlanParam(raw: string | null): PlanFilter {
    const normalized = (raw || '').trim().toUpperCase();
    if (normalized === 'PRO' || normalized === 'PREMIUM') return 'PRO';
    if (normalized === 'FREE') return 'FREE';
    return 'ALL';
}

export function AdminMembersView({ plan: forcedPlan }: { plan?: PlanFilter } = {}) {
    const router = useRouter();
    const [searchParams, setSearchParams] = useSearchParams();
    const planFilter: PlanFilter = forcedPlan ?? parsePlanParam(searchParams.get('plan'));
    const isAll = planFilter === 'ALL';
    const isPremiumTab = planFilter === 'PRO';
    const isFreeTab = planFilter === 'FREE';

    const [interval, setInterval] = useState<IntervalFilter>('ALL');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
    const [searchInput, setSearchInput] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [proData, setProData] = useState<AdminMembersResponse | null>(null);
    const [freeData, setFreeData] = useState<AdminMembersResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [updatingId, setUpdatingId] = useState<number | null>(null);

    const handlePlanChange = useCallback(
        (nextPlan: PlanFilter) => {
            if (nextPlan === planFilter) return;
            if (nextPlan === 'ALL') {
                setSearchParams({}, { replace: true });
            } else {
                setSearchParams(
                    { plan: nextPlan === 'PRO' ? 'premium' : 'free' },
                    { replace: true }
                );
            }
        },
        [planFilter, setSearchParams]
    );

    const openMemberAchievements = useCallback(
        (memberId: number) => {
            const fromKey =
                planFilter === 'PRO' ? 'premium' : planFilter === 'FREE' ? 'free' : 'users';
            router.push(`/admin/members/${memberId}/achievements?from=${fromKey}`);
        },
        [planFilter, router]
    );

    useEffect(() => {
        if (!isPremiumTab) {
            setInterval('ALL');
        }
    }, [isPremiumTab]);

    useEffect(() => {
        const timer = window.setTimeout(() => setSearchQuery(searchInput.trim()), 320);
        return () => window.clearTimeout(timer);
    }, [searchInput]);

    const loadMembers = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const [proRes, freeRes] = await Promise.all([
                getAdminMembers({
                    plan: 'PRO',
                    search: searchQuery || undefined,
                    interval: isPremiumTab ? interval : 'ALL',
                }),
                getAdminMembers({
                    plan: 'FREE',
                    search: searchQuery || undefined,
                }),
            ]);
            setProData(proRes);
            setFreeData(freeRes);
        } catch (err) {
            console.error('Failed to load users:', err);
            setError('Could not load Mule Chess users. Please try again.');
        } finally {
            setLoading(false);
        }
    }, [searchQuery, isPremiumTab, interval]);

    useEffect(() => {
        void loadMembers();
    }, [loadMembers]);

    const handleToggleStatus = async (member: AdminMemberItem, nextActive: boolean) => {
        setUpdatingId(member.id);
        try {
            await updateAdminMemberStatus(member.id, nextActive);
            toast.success(
                `${member.fullName || member.email} is now ${nextActive ? 'Active' : 'Inactive'}.`
            );
            await loadMembers();
        } catch (err: unknown) {
            const message =
                err && typeof err === 'object' && 'response' in err
                    ? (err as { response?: { data?: { message?: string } } }).response?.data
                          ?.message
                    : undefined;
            toast.error(message || 'Failed to update user status.');
        } finally {
            setUpdatingId(null);
        }
    };

    const proSummary = proData?.summary;
    const freeSummary = freeData?.summary;

    const proCount = proSummary?.total ?? 0;
    const freeCount = freeSummary?.total ?? 0;
    const totalCount = proCount + freeCount;

    const members: AdminMemberItem[] = useMemo(() => {
        const proList = proData?.members ?? [];
        const freeList = freeData?.members ?? [];
        const baseList = isPremiumTab
            ? proList
            : isFreeTab
              ? freeList
              : [...proList, ...freeList].sort((a, b) => {
                    // Premium users first, then newest registered first
                    if (a.subscriptionPlan !== b.subscriptionPlan) {
                        return a.subscriptionPlan === 'PRO' ? -1 : 1;
                    }
                    return (b.dateCreated ?? 0) - (a.dateCreated ?? 0);
                });
        if (statusFilter === 'ACTIVE') return baseList.filter((m) => m.active);
        if (statusFilter === 'INACTIVE') return baseList.filter((m) => !m.active);
        return baseList;
    }, [proData, freeData, isPremiumTab, isFreeTab, statusFilter]);

    const kpiCards = isAll
        ? [
              {
                  label: 'Total Users',
                  value: String(totalCount),
                  sub: `${proCount} Premium · ${freeCount} Free`,
                  color: BRAND_BLUE,
                  icon: <GroupsOutlinedIcon sx={{ fontSize: 22 }} />,
              },
              {
                  label: 'Premium Users',
                  value: String(proCount),
                  sub: `${proSummary?.monthlyCount ?? 0} Monthly · ${proSummary?.annualCount ?? 0} Annual`,
                  color: PREMIUM_ORANGE,
                  icon: <WorkspacePremiumOutlinedIcon sx={{ fontSize: 22 }} />,
              },
              {
                  label: 'Free Users',
                  value: String(freeCount),
                  sub: `${freeSummary?.activeCount ?? 0} active accounts`,
                  color: '#0284c7',
                  icon: <PeopleOutlineOutlinedIcon sx={{ fontSize: 22 }} />,
              },
              {
                  label: 'Total Paid by Premium',
                  value: formatMoney(proSummary?.totalPaidUsd ?? 0),
                  sub: `${(proSummary?.chessComConnectedCount ?? 0) + (freeSummary?.chessComConnectedCount ?? 0)} Chess.com linked`,
                  color: SUCCESS_GREEN,
                  icon: <AttachMoneyRoundedIcon sx={{ fontSize: 22 }} />,
              },
          ]
        : isPremiumTab
          ? [
                {
                    label: 'Total Premium Users',
                    value: String(proCount),
                    sub: `${proSummary?.activeCount ?? 0} active accounts`,
                    color: PREMIUM_ORANGE,
                    icon: <WorkspacePremiumOutlinedIcon sx={{ fontSize: 22 }} />,
                },
                {
                    label: 'Monthly Plan',
                    value: String(proSummary?.monthlyCount ?? 0),
                    sub: '$5.99 / month subscribers',
                    color: BRAND_BLUE,
                    icon: <EventRepeatOutlinedIcon sx={{ fontSize: 22 }} />,
                },
                {
                    label: 'Annual Plan',
                    value: String(proSummary?.annualCount ?? 0),
                    sub: '$53.88 / year subscribers',
                    color: '#7c3aed',
                    icon: <CalendarMonthOutlinedIcon sx={{ fontSize: 22 }} />,
                },
                {
                    label: 'Total Paid by Premium',
                    value: formatMoney(proSummary?.totalPaidUsd ?? 0),
                    sub: `${proSummary?.chessComConnectedCount ?? 0} Chess.com linked`,
                    color: SUCCESS_GREEN,
                    icon: <AttachMoneyRoundedIcon sx={{ fontSize: 22 }} />,
                },
            ]
          : [
                {
                    label: 'Total Free Users',
                    value: String(freeCount),
                    sub: 'Registered Free plan players',
                    color: BRAND_BLUE,
                    icon: <PeopleOutlineOutlinedIcon sx={{ fontSize: 22 }} />,
                },
                {
                    label: 'Active Accounts',
                    value: String(freeSummary?.activeCount ?? 0),
                    sub: `${Math.max(0, freeCount - (freeSummary?.activeCount ?? 0))} inactive`,
                    color: SUCCESS_GREEN,
                    icon: <VerifiedUserOutlinedIcon sx={{ fontSize: 22 }} />,
                },
                {
                    label: 'Chess.com Connected',
                    value: String(freeSummary?.chessComConnectedCount ?? 0),
                    sub: 'Players with linked Chess.com profiles',
                    color: '#0284c7',
                    icon: <SportsEsportsOutlinedIcon sx={{ fontSize: 22 }} />,
                },
            ];

    return (
        <DashboardContent maxWidth="xl" sx={{ mb: 4 }}>
            <Stack spacing={3}>
                {/* Plan Switcher (All / Premium / Free Users) */}
                {!forcedPlan && (
                    <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        alignItems={{ xs: 'stretch', sm: 'center' }}
                        justifyContent="space-between"
                        spacing={1.5}
                    >
                        <Box
                            sx={{
                                display: 'inline-flex',
                                flexWrap: 'wrap',
                                p: 0.5,
                                borderRadius: 2.5,
                                bgcolor: 'background.neutral',
                                border: '1px solid var(--palette-divider)',
                                gap: 0.5,
                                alignSelf: { xs: 'stretch', sm: 'flex-start' },
                            }}
                        >
                            {(
                                [
                                    {
                                        key: 'ALL' as const,
                                        label: 'All Users',
                                        count: proData && freeData ? totalCount : undefined,
                                        accent: BRAND_BLUE,
                                        icon: <GroupsOutlinedIcon sx={{ fontSize: 18 }} />,
                                    },
                                    {
                                        key: 'PRO' as const,
                                        label: 'Premium Users',
                                        count: proData ? proCount : undefined,
                                        accent: PREMIUM_ORANGE,
                                        icon: <WorkspacePremiumOutlinedIcon sx={{ fontSize: 18 }} />,
                                    },
                                    {
                                        key: 'FREE' as const,
                                        label: 'Free Users',
                                        count: freeData ? freeCount : undefined,
                                        accent: BRAND_BLUE,
                                        icon: <PeopleOutlineOutlinedIcon sx={{ fontSize: 18 }} />,
                                    },
                                ]
                            ).map((tab) => {
                                const active = planFilter === tab.key;
                                return (
                                    <Button
                                        key={tab.key}
                                        onClick={() => handlePlanChange(tab.key)}
                                        startIcon={tab.icon}
                                        sx={{
                                            flex: { xs: '1 1 auto', sm: '0 0 auto' },
                                            px: 2,
                                            py: 0.85,
                                            borderRadius: 2,
                                            textTransform: 'none',
                                            fontWeight: active ? 800 : 600,
                                            fontSize: '0.84rem',
                                            bgcolor: active ? 'background.paper' : 'transparent',
                                            color: active ? tab.accent : 'text.secondary',
                                            border: '1px solid',
                                            borderColor: active
                                                ? alpha(tab.accent, 0.28)
                                                : 'transparent',
                                            boxShadow: active
                                                ? '0 2px 8px rgba(15, 23, 42, 0.06)'
                                                : 'none',
                                            '&:hover': {
                                                bgcolor: active
                                                    ? 'background.paper'
                                                    : alpha(tab.accent, 0.06),
                                            },
                                        }}
                                    >
                                        <span>{tab.label}</span>
                                        {typeof tab.count === 'number' && (
                                            <Box
                                                component="span"
                                                sx={{
                                                    ml: 0.9,
                                                    px: 0.8,
                                                    py: 0.1,
                                                    borderRadius: 999,
                                                    fontSize: '0.7rem',
                                                    fontWeight: 800,
                                                    bgcolor: active
                                                        ? alpha(tab.accent, 0.14)
                                                        : 'background.paper',
                                                    color: active ? tab.accent : 'text.secondary',
                                                }}
                                            >
                                                {tab.count}
                                            </Box>
                                        )}
                                    </Button>
                                );
                            })}
                        </Box>
                    </Stack>
                )}

                {/* KPI Cards */}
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
                            {isPremiumTab &&
                                (
                                    [
                                        { value: 'ALL', label: 'All Premium' },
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
                                                bgcolor: selected
                                                    ? '#124578'
                                                    : alpha(BRAND_BLUE, 0.06),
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
                                    {isPremiumTab ? (
                                        <WorkspacePremiumOutlinedIcon
                                            sx={{ fontSize: 48, color: alpha(PREMIUM_ORANGE, 0.3), mb: 1.5 }}
                                        />
                                    ) : (
                                        <PeopleOutlineOutlinedIcon
                                            sx={{ fontSize: 48, color: alpha(BRAND_BLUE, 0.25), mb: 1.5 }}
                                        />
                                    )}
                                    <Typography sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
                                        {searchQuery ||
                                        statusFilter !== 'ALL' ||
                                        (isPremiumTab && interval !== 'ALL')
                                            ? `No ${isPremiumTab ? 'Premium' : isFreeTab ? 'Free' : ''} users match your filters`
                                            : `No Mule Chess ${isPremiumTab ? 'Premium ' : isFreeTab ? 'Free ' : ''}users yet`}
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                        {isPremiumTab
                                            ? 'Players who subscribe to Mule Chess Premium (Monthly or Annual) will appear here.'
                                            : isFreeTab
                                              ? 'Registered users on the Free plan will appear here.'
                                              : 'Registered Premium and Free users will appear here.'}
                                    </Typography>
                                </Box>
                            ) : (
                                <Table sx={{ minWidth: 1060 }}>
                                    <TableHead>
                                        <TableRow sx={{ bgcolor: 'background.neutral' }}>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>User</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Sign-up</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Phone</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Chess.com</TableCell>
                                            {isPremiumTab ? (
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
                                            ) : isAll ? (
                                                <>
                                                    <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                                        Plan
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
                                            <TableCell align="right" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                                Active / Inactive
                                            </TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {members.map((member) => {
                                            const memberIsPremium = member.subscriptionPlan === 'PRO';
                                            const isGoogleSignup = member.provider?.toUpperCase() === 'GOOGLE';
                                            const isAppleSignup = member.provider?.toUpperCase() === 'APPLE';
                                            const isAnnual = member.billingInterval?.toUpperCase() === 'ANNUAL';
                                            const ach = member.achievements;
                                            const busy = updatingId === member.id;
                                            const normalizedRole = (member.role || 'user').toLowerCase();
                                            const canToggleStatus =
                                                normalizedRole !== 'admin' &&
                                                normalizedRole !== 'manager';
                                            return (
                                                <TableRow
                                                    key={member.id}
                                                    hover
                                                    onClick={() => openMemberAchievements(member.id)}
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
                                                                    bgcolor: memberIsPremium
                                                                        ? alpha(PREMIUM_ORANGE, 0.14)
                                                                        : alpha(BRAND_BLUE, 0.12),
                                                                    color: memberIsPremium
                                                                        ? PREMIUM_ORANGE
                                                                        : BRAND_BLUE,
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
                                                        <Chip
                                                            size="small"
                                                            icon={
                                                                isGoogleSignup ? (
                                                                    <GoogleIcon
                                                                        sx={{
                                                                            fontSize: '14px !important',
                                                                            color: '#1d4ed8 !important',
                                                                        }}
                                                                    />
                                                                ) : isAppleSignup ? (
                                                                    <AppleIcon
                                                                        sx={{
                                                                            fontSize: '15px !important',
                                                                            color: '#0f172a !important',
                                                                        }}
                                                                    />
                                                                ) : (
                                                                    <MailOutlineRoundedIcon
                                                                        sx={{
                                                                            fontSize: '14px !important',
                                                                            color: '#047857 !important',
                                                                        }}
                                                                    />
                                                                )
                                                            }
                                                            label={isGoogleSignup ? 'Google' : isAppleSignup ? 'Apple' : 'Local'}
                                                            sx={{
                                                                height: 24,
                                                                fontWeight: 700,
                                                                fontSize: '0.72rem',
                                                                bgcolor: isGoogleSignup
                                                                    ? alpha('#2563eb', 0.12)
                                                                    : isAppleSignup
                                                                      ? alpha('#0f172a', 0.1)
                                                                      : alpha('#059669', 0.12),
                                                                color: isGoogleSignup
                                                                    ? '#1d4ed8'
                                                                    : isAppleSignup
                                                                      ? '#0f172a'
                                                                      : '#047857',
                                                                border: `1px solid ${
                                                                    isGoogleSignup
                                                                        ? alpha('#2563eb', 0.25)
                                                                        : isAppleSignup
                                                                          ? alpha('#0f172a', 0.22)
                                                                          : alpha('#059669', 0.25)
                                                                }`,
                                                            }}
                                                        />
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

                                                    {isPremiumTab ? (
                                                        <>
                                                            <TableCell>
                                                                <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
                                                                    <Chip
                                                                        size="small"
                                                                        label="PREMIUM"
                                                                        sx={{
                                                                            height: 22,
                                                                            fontWeight: 800,
                                                                            fontSize: '0.66rem',
                                                                            bgcolor: alpha(PREMIUM_ORANGE, 0.14),
                                                                            color: PREMIUM_ORANGE,
                                                                            border: `1px solid ${alpha(PREMIUM_ORANGE, 0.35)}`,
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
                                                    ) : isAll ? (
                                                        <>
                                                            <TableCell>
                                                                {memberIsPremium ? (
                                                                    <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
                                                                        <Chip
                                                                            size="small"
                                                                            label="PREMIUM"
                                                                            sx={{
                                                                                height: 22,
                                                                                fontWeight: 800,
                                                                                fontSize: '0.66rem',
                                                                                bgcolor: alpha(PREMIUM_ORANGE, 0.14),
                                                                                color: PREMIUM_ORANGE,
                                                                                border: `1px solid ${alpha(PREMIUM_ORANGE, 0.35)}`,
                                                                            }}
                                                                        />
                                                                        <Chip
                                                                            size="small"
                                                                            label={isAnnual ? 'Annual' : 'Monthly'}
                                                                            sx={{
                                                                                height: 22,
                                                                                fontWeight: 800,
                                                                                fontSize: '0.68rem',
                                                                                bgcolor: isAnnual
                                                                                    ? alpha('#7c3aed', 0.16)
                                                                                    : alpha('#38bdf8', 0.14),
                                                                                color: isAnnual ? '#a78bfa' : '#38bdf8',
                                                                            }}
                                                                        />
                                                                    </Stack>
                                                                ) : (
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
                                                                )}
                                                            </TableCell>

                                                            <TableCell>
                                                                {member.totalPaidUsd > 0 || member.orderCount > 0 ? (
                                                                    <>
                                                                        <Typography
                                                                            variant="subtitle2"
                                                                            sx={{ fontWeight: 800, color: 'text.primary' }}
                                                                        >
                                                                            {formatMoney(member.totalPaidUsd)}
                                                                        </Typography>
                                                                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                                                            {member.orderCount}{' '}
                                                                            {member.orderCount === 1 ? 'order' : 'orders'}
                                                                        </Typography>
                                                                    </>
                                                                ) : (
                                                                    <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                                                                        —
                                                                    </Typography>
                                                                )}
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
                                                                    openMemberAchievements(member.id);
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

                                                    <TableCell
                                                        align="right"
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        <Tooltip
                                                            title={
                                                                canToggleStatus
                                                                    ? member.active
                                                                        ? 'Deactivate user account'
                                                                        : 'Activate user account'
                                                                    : 'Admin and Manager accounts are managed separately'
                                                            }
                                                            arrow
                                                        >
                                                            <span>
                                                                <Stack
                                                                    direction="row"
                                                                    spacing={0.75}
                                                                    justifyContent="flex-end"
                                                                    alignItems="center"
                                                                >
                                                                    <Switch
                                                                        size="small"
                                                                        checked={member.active}
                                                                        disabled={busy || !canToggleStatus}
                                                                        color="success"
                                                                        onChange={(_, checked) =>
                                                                            void handleToggleStatus(
                                                                                member,
                                                                                checked
                                                                            )
                                                                        }
                                                                        inputProps={{
                                                                            'aria-label': `Toggle ${member.fullName || member.email} active status`,
                                                                        }}
                                                                    />
                                                                    <Button
                                                                        size="small"
                                                                        variant="outlined"
                                                                        disabled={busy || !canToggleStatus}
                                                                        onClick={() =>
                                                                            void handleToggleStatus(
                                                                                member,
                                                                                !member.active
                                                                            )
                                                                        }
                                                                        sx={{
                                                                            textTransform: 'none',
                                                                            fontWeight: 700,
                                                                            fontSize: '0.72rem',
                                                                            borderRadius: 1.75,
                                                                            px: 1.25,
                                                                            py: 0.3,
                                                                            minWidth: 88,
                                                                            borderColor: member.active
                                                                                ? alpha(DANGER_RED, 0.4)
                                                                                : alpha(SUCCESS_GREEN, 0.45),
                                                                            color: member.active
                                                                                ? DANGER_RED
                                                                                : SUCCESS_GREEN,
                                                                            '&:hover': {
                                                                                borderColor: member.active
                                                                                    ? DANGER_RED
                                                                                    : SUCCESS_GREEN,
                                                                                bgcolor: member.active
                                                                                    ? alpha(DANGER_RED, 0.06)
                                                                                    : alpha(SUCCESS_GREEN, 0.06),
                                                                            },
                                                                        }}
                                                                    >
                                                                        {busy ? (
                                                                            <CircularProgress
                                                                                size={14}
                                                                                color="inherit"
                                                                            />
                                                                        ) : member.active ? (
                                                                            'Deactivate'
                                                                        ) : (
                                                                            'Activate'
                                                                        )}
                                                                    </Button>
                                                                </Stack>
                                                            </span>
                                                        </Tooltip>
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
