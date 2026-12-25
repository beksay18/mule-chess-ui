import { useState, useEffect, useCallback } from 'react';
import dayjs from 'dayjs';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import AttachMoneyRoundedIcon from '@mui/icons-material/AttachMoneyRounded';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import PeopleOutlineOutlinedIcon from '@mui/icons-material/PeopleOutlineOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined';

import {
    getAdminOrders,
    getAdminMembers,
    getAdminManagers,
    type AdminOrdersResponse,
    type AdminMembersResponse,
    type AdminManagersResponse,
} from 'src/api/admin';
import { MuleGemIcon } from 'src/components/gem';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';

import { PlayerAchievementsDialog } from './player-achievements-dialog';

const BRAND_BLUE = '#175195';
const SUCCESS_GREEN = '#059669';
const PRO_ORANGE = '#ea580c';
const PURPLE = '#7c3aed';
const DANGER_RED = '#dc2626';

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

export function AdminDashboardView({ isAdmin }: { isAdmin: boolean }) {
    const router = useRouter();
    const [ordersData, setOrdersData] = useState<AdminOrdersResponse | null>(null);
    const [proData, setProData] = useState<AdminMembersResponse | null>(null);
    const [freeData, setFreeData] = useState<AdminMembersResponse | null>(null);
    const [managersData, setManagersData] = useState<AdminManagersResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedPlayer, setSelectedPlayer] = useState<{ id: number; name: string } | null>(null);

    const loadAll = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const [orders, pro, free, managers] = await Promise.all([
                getAdminOrders(),
                getAdminMembers({ plan: 'PRO' }),
                getAdminMembers({ plan: 'FREE' }),
                isAdmin ? getAdminManagers() : Promise.resolve(null),
            ]);
            setOrdersData(orders);
            setProData(pro);
            setFreeData(free);
            setManagersData(managers);
        } catch (err) {
            console.error('Failed to load dashboard overview:', err);
            setError('Could not load dashboard metrics. Please try again.');
        } finally {
            setLoading(false);
        }
    }, [isAdmin]);

    useEffect(() => {
        void loadAll();
    }, [loadAll]);

    const orderSummary = ordersData?.summary;
    const proSummary = proData?.summary;
    const freeSummary = freeData?.summary;
    const managerSummary = managersData?.summary;

    const totalPro = proSummary?.total ?? orderSummary?.activeProUsers ?? 0;
    const totalFree = freeSummary?.total ?? orderSummary?.freeUsers ?? 0;
    const totalPlayers = totalPro + totalFree;
    const proConversionPct = totalPlayers > 0 ? Math.round((totalPro / totalPlayers) * 100) : 0;

    const monthlyPro = proSummary?.monthlyCount ?? 0;
    const annualPro = proSummary?.annualCount ?? 0;
    const annualSharePct = totalPro > 0 ? Math.round((annualPro / totalPro) * 100) : 0;

    const recentOrders = (ordersData?.orders ?? []).slice(0, 5);
    const newestPlayers = [...(proData?.members ?? []), ...(freeData?.members ?? [])]
        .sort((a, b) => (b.dateCreated ?? 0) - (a.dateCreated ?? 0))
        .slice(0, 5);
    const recentManagers = (managersData?.managers ?? []).slice(0, 5);

    const kpiCards = [
        {
            label: 'Total Revenue',
            value: formatMoney(orderSummary?.totalRevenueUsd ?? 0),
            sub: `${orderSummary?.totalOrders ?? 0} total paid orders`,
            color: SUCCESS_GREEN,
            icon: <AttachMoneyRoundedIcon sx={{ fontSize: 22 }} />,
            onClick: () => router.push('/admin/orders'),
        },
        {
            label: 'Estimated MRR',
            value: formatMoney(orderSummary?.estimatedMrrUsd ?? 0),
            sub: `${orderSummary?.monthlyOrders ?? 0} Monthly · ${orderSummary?.annualOrders ?? 0} Annual orders`,
            color: BRAND_BLUE,
            icon: <TrendingUpRoundedIcon sx={{ fontSize: 22 }} />,
            onClick: () => router.push('/admin/orders'),
        },
        {
            label: 'Mule Chess Pro Users',
            value: String(totalPro),
            sub: `${monthlyPro} Monthly · ${annualPro} Annual`,
            color: PRO_ORANGE,
            icon: <WorkspacePremiumOutlinedIcon sx={{ fontSize: 22 }} />,
            onClick: () => router.push('/admin/pro-users'),
        },
        {
            label: 'Mule Chess Free Users',
            value: String(totalFree),
            sub: `${freeSummary?.chessComConnectedCount ?? 0} Chess.com connected`,
            color: '#0284c7',
            icon: <PeopleOutlineOutlinedIcon sx={{ fontSize: 22 }} />,
            onClick: () => router.push('/admin/free-users'),
        },
    ];

    if (loading && !ordersData) {
        return (
            <DashboardContent maxWidth="xl" sx={{ mb: 4 }}>
                <Box sx={{ py: 12, display: 'flex', justifyContent: 'center' }}>
                    <CircularProgress sx={{ color: BRAND_BLUE }} />
                </Box>
            </DashboardContent>
        );
    }

    return (
        <DashboardContent maxWidth="xl" sx={{ mb: 4 }}>
            <Stack spacing={3}>
                {/* Action Row */}
                <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    alignItems={{ sm: 'center' }}
                    justifyContent="space-between"
                    spacing={1.5}
                >
                    <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                        {isAdmin
                            ? 'Full overview of Mule Chess revenue, Pro & Free members, and Manager access.'
                            : 'Overview of Mule Chess Pro orders, revenue, and Pro & Free members.'}
                    </Typography>

                    <Stack direction="row" spacing={1}>
                        <Button
                            size="small"
                            variant="outlined"
                            startIcon={<RefreshRoundedIcon />}
                            disabled={loading}
                            onClick={() => void loadAll()}
                            sx={{
                                textTransform: 'none',
                                fontWeight: 700,
                                borderRadius: 2,
                                borderColor: 'divider',
                                color: 'primary.main',
                                bgcolor: 'background.paper',
                            }}
                        >
                            Refresh
                        </Button>
                        {isAdmin && (
                            <Button
                                size="small"
                                variant="contained"
                                startIcon={<ManageAccountsOutlinedIcon />}
                                onClick={() => router.push('/admin/managers')}
                                sx={{
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    borderRadius: 2,
                                    bgcolor: BRAND_BLUE,
                                    '&:hover': { bgcolor: '#124578' },
                                }}
                            >
                                Manage Managers
                            </Button>
                        )}
                    </Stack>
                </Stack>

                {error && (
                    <Alert severity="error" sx={{ borderRadius: 2.5 }}>
                        {error}
                    </Alert>
                )}

                {/* Top KPI Row */}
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
                            onClick={card.onClick}
                            sx={{
                                p: 2.5,
                                borderRadius: 3,
                                border: `1px solid ${alpha(BRAND_BLUE, 0.1)}`,
                                boxShadow: `0 4px 20px ${alpha(BRAND_BLUE, 0.05)}`,
                                cursor: 'pointer',
                                transition: 'transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease',
                                '&:hover': {
                                    transform: 'translateY(-2px)',
                                    borderColor: alpha(BRAND_BLUE, 0.28),
                                    boxShadow: `0 10px 26px ${alpha(BRAND_BLUE, 0.1)}`,
                                },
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
                                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.5 }}>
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

                {/* Middle Grid: Recent Pro Orders + Plan & Subscription Breakdown */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                            xs: '1fr',
                            lg: 'minmax(0, 1.45fr) minmax(0, 1fr)',
                        },
                        gap: 2.5,
                    }}
                >
                    {/* Recent Pro Orders */}
                    <Card
                        sx={{
                            p: 2.5,
                            borderRadius: 3,
                            border: `1px solid ${alpha(BRAND_BLUE, 0.12)}`,
                            boxShadow: `0 4px 24px ${alpha(BRAND_BLUE, 0.05)}`,
                            display: 'flex',
                            flexDirection: 'column',
                        }}
                    >
                        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
                            <Stack direction="row" alignItems="center" spacing={1}>
                                <ReceiptLongOutlinedIcon sx={{ color: BRAND_BLUE, fontSize: 20 }} />
                                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                    Recent Orders
                                </Typography>
                            </Stack>
                            <Button
                                size="small"
                                endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />}
                                onClick={() => router.push('/admin/orders')}
                                sx={{ textTransform: 'none', fontWeight: 700, color: BRAND_BLUE }}
                            >
                                View all
                            </Button>
                        </Stack>

                        {recentOrders.length === 0 ? (
                            <Box sx={{ py: 5, textAlign: 'center' }}>
                                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                    No orders yet. Pro upgrades and Mule Chess Gem purchases will appear here.
                                </Typography>
                            </Box>
                        ) : (
                            <Stack spacing={1.25}>
                                {recentOrders.map((order) => {
                                    const isGems =
                                        order.plan?.toUpperCase() === 'GEMS' ||
                                        (typeof order.gemsPurchased === 'number' &&
                                            order.gemsPurchased > 0);
                                    const isAnnual = order.billingInterval?.toUpperCase() === 'ANNUAL';
                                    return (
                                        <Stack
                                            key={order.id}
                                            direction="row"
                                            alignItems="center"
                                            justifyContent="space-between"
                                            spacing={1.5}
                                            sx={{
                                                p: 1.5,
                                                borderRadius: 2.25,
                                                bgcolor: 'background.neutral',
                                                border: '1px solid var(--palette-divider)',
                                            }}
                                        >
                                            <Stack direction="row" alignItems="center" spacing={1.5} sx={{ minWidth: 0 }}>
                                                <Avatar
                                                    sx={{
                                                        width: 36,
                                                        height: 36,
                                                        fontSize: '0.78rem',
                                                        fontWeight: 800,
                                                        bgcolor: alpha(BRAND_BLUE, 0.16),
                                                        color: '#38bdf8',
                                                    }}
                                                >
                                                    {initialsOf(order.customerName || order.customerEmail)}
                                                </Avatar>
                                                <Box sx={{ minWidth: 0 }}>
                                                    <Typography variant="subtitle2" noWrap sx={{ fontWeight: 700, color: 'text.primary' }}>
                                                        {order.customerName || order.customerEmail}
                                                    </Typography>
                                                    <Typography variant="caption" noWrap sx={{ color: 'text.secondary', display: 'block' }}>
                                                        {order.orderNumber} · {formatDate(order.purchasedAt)}
                                                    </Typography>
                                                </Box>
                                            </Stack>

                                            <Stack direction="row" alignItems="center" spacing={1.25} sx={{ flexShrink: 0 }}>
                                                {isGems ? (
                                                    <Chip
                                                        size="small"
                                                        icon={<MuleGemIcon size={13} />}
                                                        label={`${(order.gemsPurchased ?? 0).toLocaleString()} Gems`}
                                                        sx={{
                                                            height: 22,
                                                            fontWeight: 800,
                                                            fontSize: '0.7rem',
                                                            bgcolor: alpha('#0284c7', 0.14),
                                                            color: '#38bdf8',
                                                            border: `1px solid ${alpha('#0284c7', 0.35)}`,
                                                            '& .MuiChip-icon': { ml: 0.6 },
                                                        }}
                                                    />
                                                ) : (
                                                    <Chip
                                                        size="small"
                                                        label={isAnnual ? 'Annual' : 'Monthly'}
                                                        sx={{
                                                            height: 22,
                                                            fontWeight: 800,
                                                            fontSize: '0.7rem',
                                                            bgcolor: isAnnual
                                                                ? alpha(PURPLE, 0.16)
                                                                : alpha('#38bdf8', 0.14),
                                                            color: isAnnual ? '#a78bfa' : '#38bdf8',
                                                        }}
                                                    />
                                                )}
                                                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                                    {formatMoney(order.amountUsd)}
                                                </Typography>
                                            </Stack>
                                        </Stack>
                                    );
                                })}
                            </Stack>
                        )}
                    </Card>

                    {/* Subscription & Plan Mix */}
                    <Card
                        sx={{
                            p: 2.5,
                            borderRadius: 3,
                            border: `1px solid ${alpha(BRAND_BLUE, 0.12)}`,
                            boxShadow: `0 4px 24px ${alpha(BRAND_BLUE, 0.05)}`,
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: 2.5,
                        }}
                    >
                        <Box>
                            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary', mb: 2 }}>
                                Membership & Subscription Mix
                            </Typography>

                            <Stack spacing={2.5}>
                                <Box>
                                    <Stack direction="row" justifyContent="space-between" mb={0.75}>
                                        <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                            Pro Conversion Rate
                                        </Typography>
                                        <Typography variant="body2" sx={{ fontWeight: 800, color: PRO_ORANGE }}>
                                            {proConversionPct}% ({totalPro}/{totalPlayers})
                                        </Typography>
                                    </Stack>
                                    <LinearProgress
                                        variant="determinate"
                                        value={proConversionPct}
                                        sx={{
                                            height: 9,
                                            borderRadius: 999,
                                            bgcolor: 'background.neutral',
                                            '& .MuiLinearProgress-bar': {
                                                borderRadius: 999,
                                                bgcolor: PRO_ORANGE,
                                            },
                                        }}
                                    />
                                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.6 }}>
                                        {totalPro} Pro users · {totalFree} Free users
                                    </Typography>
                                </Box>

                                <Box>
                                    <Stack direction="row" justifyContent="space-between" mb={0.75}>
                                        <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                            Annual vs Monthly Pro Split
                                        </Typography>
                                        <Typography variant="body2" sx={{ fontWeight: 800, color: PURPLE }}>
                                            {annualSharePct}% Annual
                                        </Typography>
                                    </Stack>
                                    <LinearProgress
                                        variant="determinate"
                                        value={annualSharePct}
                                        sx={{
                                            height: 9,
                                            borderRadius: 999,
                                            bgcolor: alpha(BRAND_BLUE, 0.16),
                                            '& .MuiLinearProgress-bar': {
                                                borderRadius: 999,
                                                bgcolor: PURPLE,
                                            },
                                        }}
                                    />
                                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.6 }}>
                                        {annualPro} Annual ($53.88/yr) · {monthlyPro} Monthly ($5.99/mo)
                                    </Typography>
                                </Box>
                            </Stack>
                        </Box>

                        <Stack direction="row" spacing={1.25}>
                            <Button
                                fullWidth
                                variant="outlined"
                                onClick={() => router.push('/admin/pro-users')}
                                sx={{
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    borderRadius: 2,
                                    borderColor: alpha(PRO_ORANGE, 0.4),
                                    color: PRO_ORANGE,
                                    '&:hover': { borderColor: PRO_ORANGE, bgcolor: alpha(PRO_ORANGE, 0.05) },
                                }}
                            >
                                Pro Users
                            </Button>
                            <Button
                                fullWidth
                                variant="outlined"
                                onClick={() => router.push('/admin/free-users')}
                                sx={{
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    borderRadius: 2,
                                    borderColor: alpha(BRAND_BLUE, 0.35),
                                    color: BRAND_BLUE,
                                    '&:hover': { borderColor: BRAND_BLUE, bgcolor: alpha(BRAND_BLUE, 0.05) },
                                }}
                            >
                                Free Users
                            </Button>
                        </Stack>
                    </Card>
                </Box>

                {/* Bottom Grid: Newest Users + (Admin Only) Managers Overview */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                            xs: '1fr',
                            lg: isAdmin ? 'minmax(0, 1fr) minmax(0, 1fr)' : '1fr',
                        },
                        gap: 2.5,
                    }}
                >
                    {/* Newest Players */}
                    <Card
                        sx={{
                            p: 2.5,
                            borderRadius: 3,
                            border: `1px solid ${alpha(BRAND_BLUE, 0.12)}`,
                            boxShadow: `0 4px 24px ${alpha(BRAND_BLUE, 0.05)}`,
                        }}
                    >
                        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
                            <Stack direction="row" alignItems="center" spacing={1}>
                                <PeopleOutlineOutlinedIcon sx={{ color: BRAND_BLUE, fontSize: 20 }} />
                                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                    Newest Registered Users
                                </Typography>
                            </Stack>
                            <Button
                                size="small"
                                endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />}
                                onClick={() => router.push('/admin/free-users')}
                                sx={{ textTransform: 'none', fontWeight: 700, color: BRAND_BLUE }}
                            >
                                View users
                            </Button>
                        </Stack>

                        {newestPlayers.length === 0 ? (
                            <Typography variant="body2" sx={{ color: 'text.secondary', py: 4, textAlign: 'center' }}>
                                No registered players yet.
                            </Typography>
                        ) : (
                            <Stack spacing={1.25}>
                                {newestPlayers.map((player) => {
                                    const isPro = player.subscriptionPlan === 'PRO';
                                    return (
                                        <Stack
                                            key={player.id}
                                            direction="row"
                                            alignItems="center"
                                            justifyContent="space-between"
                                            spacing={1.5}
                                            onClick={() =>
                                                setSelectedPlayer({
                                                    id: player.id,
                                                    name: player.fullName || player.email,
                                                })
                                            }
                                            sx={{
                                                p: 1.5,
                                                borderRadius: 2.25,
                                                bgcolor: 'background.neutral',
                                                border: '1px solid var(--palette-divider)',
                                                cursor: 'pointer',
                                                transition: 'border-color 140ms ease',
                                                '&:hover': {
                                                    borderColor: alpha(BRAND_BLUE, 0.45),
                                                },
                                            }}
                                        >
                                            <Stack direction="row" alignItems="center" spacing={1.5} sx={{ minWidth: 0 }}>
                                                <Avatar
                                                    sx={{
                                                        width: 34,
                                                        height: 34,
                                                        fontSize: '0.76rem',
                                                        fontWeight: 800,
                                                        bgcolor: isPro
                                                            ? alpha(PRO_ORANGE, 0.14)
                                                            : alpha(BRAND_BLUE, 0.16),
                                                        color: isPro ? PRO_ORANGE : '#38bdf8',
                                                    }}
                                                >
                                                    {initialsOf(player.fullName || player.email)}
                                                </Avatar>
                                                <Box sx={{ minWidth: 0 }}>
                                                    <Typography variant="subtitle2" noWrap sx={{ fontWeight: 700, color: 'text.primary' }}>
                                                        {player.fullName || player.email}
                                                    </Typography>
                                                    <Typography variant="caption" noWrap sx={{ color: 'text.secondary', display: 'block' }}>
                                                        {player.email}
                                                    </Typography>
                                                </Box>
                                            </Stack>

                                            <Stack direction="row" alignItems="center" spacing={1} sx={{ flexShrink: 0 }}>
                                                <Chip
                                                    size="small"
                                                    label={
                                                        isPro
                                                            ? `PRO · ${player.billingInterval === 'ANNUAL' ? 'Annual' : 'Monthly'}`
                                                            : 'FREE'
                                                    }
                                                    sx={{
                                                        height: 22,
                                                        fontWeight: 800,
                                                        fontSize: '0.7rem',
                                                        bgcolor: isPro ? alpha(PRO_ORANGE, 0.14) : 'background.paper',
                                                        color: isPro ? PRO_ORANGE : 'text.secondary',
                                                    }}
                                                />
                                                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                                                    {formatDate(player.dateCreated)}
                                                </Typography>
                                            </Stack>
                                        </Stack>
                                    );
                                })}
                            </Stack>
                        )}
                    </Card>

                    {/* Admin-Only Managers Overview */}
                    {isAdmin && (
                        <Card
                            sx={{
                                p: 2.5,
                                borderRadius: 3,
                                border: `1px solid ${alpha(BRAND_BLUE, 0.12)}`,
                                boxShadow: `0 4px 24px ${alpha(BRAND_BLUE, 0.05)}`,
                            }}
                        >
                            <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
                                <Stack direction="row" alignItems="center" spacing={1}>
                                    <ManageAccountsOutlinedIcon sx={{ color: BRAND_BLUE, fontSize: 20 }} />
                                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'text.primary' }}>
                                        Managers Team
                                    </Typography>
                                    <Chip
                                        size="small"
                                        label={`${managerSummary?.active ?? 0} Active / ${managerSummary?.inactive ?? 0} Inactive`}
                                        sx={{
                                            height: 22,
                                            fontWeight: 700,
                                            fontSize: '0.7rem',
                                            bgcolor: alpha(BRAND_BLUE, 0.08),
                                            color: BRAND_BLUE,
                                        }}
                                    />
                                </Stack>
                                <Button
                                    size="small"
                                    endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />}
                                    onClick={() => router.push('/admin/managers')}
                                    sx={{ textTransform: 'none', fontWeight: 700, color: BRAND_BLUE }}
                                >
                                    Manage
                                </Button>
                            </Stack>

                            {recentManagers.length === 0 ? (
                                <Typography variant="body2" sx={{ color: 'text.secondary', py: 4, textAlign: 'center' }}>
                                    No managers added yet. Click Manage to create a manager account.
                                </Typography>
                            ) : (
                                <Stack spacing={1.25}>
                                    {recentManagers.map((manager) => (
                                        <Stack
                                            key={manager.id}
                                            direction="row"
                                            alignItems="center"
                                            justifyContent="space-between"
                                            spacing={1.5}
                                            sx={{
                                                p: 1.5,
                                                borderRadius: 2.25,
                                                bgcolor: 'background.neutral',
                                                border: '1px solid var(--palette-divider)',
                                            }}
                                        >
                                            <Stack direction="row" alignItems="center" spacing={1.5} sx={{ minWidth: 0 }}>
                                                <Avatar
                                                    sx={{
                                                        width: 34,
                                                        height: 34,
                                                        fontSize: '0.76rem',
                                                        fontWeight: 800,
                                                        bgcolor: manager.active
                                                            ? alpha(BRAND_BLUE, 0.16)
                                                            : 'background.paper',
                                                        color: manager.active ? '#38bdf8' : 'text.secondary',
                                                    }}
                                                >
                                                    {initialsOf(manager.fullName || manager.email)}
                                                </Avatar>
                                                <Box sx={{ minWidth: 0 }}>
                                                    <Typography variant="subtitle2" noWrap sx={{ fontWeight: 700, color: 'text.primary' }}>
                                                        {manager.fullName || manager.email}
                                                    </Typography>
                                                    <Typography variant="caption" noWrap sx={{ color: 'text.secondary', display: 'block' }}>
                                                        {manager.email}
                                                    </Typography>
                                                </Box>
                                            </Stack>

                                            <Chip
                                                size="small"
                                                label={manager.active ? 'Active' : 'Inactive'}
                                                sx={{
                                                    height: 22,
                                                    fontWeight: 800,
                                                    fontSize: '0.7rem',
                                                    bgcolor: manager.active
                                                        ? alpha(SUCCESS_GREEN, 0.12)
                                                        : alpha(DANGER_RED, 0.1),
                                                    color: manager.active ? SUCCESS_GREEN : DANGER_RED,
                                                }}
                                            />
                                        </Stack>
                                    ))}
                                </Stack>
                            )}
                        </Card>
                    )}
                </Box>
            </Stack>

            <PlayerAchievementsDialog
                playerId={selectedPlayer?.id ?? null}
                playerName={selectedPlayer?.name}
                onClose={() => setSelectedPlayer(null)}
            />
        </DashboardContent>
    );
}
