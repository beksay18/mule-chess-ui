import { useMemo, useState, useEffect, useCallback } from 'react';
import dayjs from 'dayjs';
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
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import OutlinedInput from '@mui/material/OutlinedInput';
import Select from '@mui/material/Select';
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
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SearchIcon from '@mui/icons-material/Search';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined';

import {
    getAdminOrders,
    type AdminOrderItem,
    type AdminOrdersResponse,
} from 'src/api/admin';
import { MuleGemIcon } from 'src/components/gem';
import { Scrollbar } from 'src/components/scrollbar';
import { DashboardContent } from 'src/layouts/dashboard';

const BRAND_BLUE = '#175195';
const SUCCESS_GREEN = '#059669';
const PRO_ORANGE = '#ea580c';
const GEM_CYAN = '#0284c7';

type IntervalFilter = 'ALL' | 'MONTHLY' | 'ANNUAL' | 'GEMS';

function isGemOrder(order: AdminOrderItem): boolean {
    return (
        order.plan?.toUpperCase() === 'GEMS' ||
        (typeof order.gemsPurchased === 'number' && order.gemsPurchased > 0)
    );
}

function formatMoney(amount: number | null | undefined, currency = 'USD'): string {
    const val = typeof amount === 'number' ? amount : 0;
    try {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(val);
    } catch {
        return `$${val.toFixed(2)}`;
    }
}

function formatDateTime(ts: number | null | undefined): string {
    if (!ts) return '—';
    return dayjs(ts).format('MMM D, YYYY · h:mm A');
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

function formatMonthLabel(ym: string): string {
    if (!ym || ym === 'ALL') return 'All Months';
    const parsed = dayjs(`${ym}-01`);
    return parsed.isValid() ? parsed.format('MMMM YYYY') : ym;
}

function extractOrderMonths(
    availableMonths?: string[],
    orders: AdminOrderItem[] = []
): string[] {
    const set = new Set<string>();
    if (availableMonths && availableMonths.length > 0) {
        for (const ym of availableMonths) {
            if (/^\d{4}-\d{2}$/.test(ym)) set.add(ym);
        }
    } else {
        for (const order of orders) {
            if (order.purchasedAt) {
                set.add(dayjs(order.purchasedAt).format('YYYY-MM'));
            }
        }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export function AdminOrdersView() {
    const [interval, setInterval] = useState<IntervalFilter>('ALL');
    const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
    const [knownMonths, setKnownMonths] = useState<string[]>([]);
    const [searchInput, setSearchInput] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [data, setData] = useState<AdminOrdersResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedOrder, setSelectedOrder] = useState<AdminOrderItem | null>(null);

    const monthOptions = useMemo(() => {
        if (data?.availableMonths) {
            return extractOrderMonths(data.availableMonths);
        }
        return knownMonths;
    }, [data?.availableMonths, knownMonths]);
    const selectedMonthLabel = formatMonthLabel(selectedMonth);

    useEffect(() => {
        const timer = window.setTimeout(() => setSearchQuery(searchInput.trim()), 320);
        return () => window.clearTimeout(timer);
    }, [searchInput]);

    const loadOrders = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const response = await getAdminOrders({
                search: searchQuery || undefined,
                interval,
                month: selectedMonth,
            });
            setData(response);
            const extracted = extractOrderMonths(response.availableMonths, response.orders);
            if (response.availableMonths) {
                setKnownMonths(extracted);
            } else if (selectedMonth === 'ALL' && !searchQuery && interval === 'ALL') {
                setKnownMonths(extracted);
            }
        } catch (err) {
            console.error('Failed to load orders:', err);
            setError('Could not load Pro subscription orders. Please try again.');
        } finally {
            setLoading(false);
        }
    }, [searchQuery, interval, selectedMonth]);

    useEffect(() => {
        void loadOrders();
    }, [loadOrders]);

    const summary = data?.summary;
    const orders = data?.orders ?? [];

    const kpiCards = [
        {
            label: selectedMonth === 'ALL' ? 'Total Revenue' : `Revenue · ${selectedMonthLabel}`,
            value: formatMoney(summary?.totalRevenueUsd ?? 0),
            sub:
                selectedMonth === 'ALL'
                    ? `${summary?.totalOrders ?? 0} total paid orders`
                    : `${summary?.totalOrders ?? 0} paid ${summary?.totalOrders === 1 ? 'order' : 'orders'} in ${selectedMonthLabel}`,
            color: SUCCESS_GREEN,
            icon: <AttachMoneyRoundedIcon sx={{ fontSize: 22 }} />,
        },
        {
            label: 'Estimated MRR',
            value: formatMoney(summary?.estimatedMrrUsd ?? 0),
            sub: 'Active monthly recurring value',
            color: BRAND_BLUE,
            icon: <TrendingUpRoundedIcon sx={{ fontSize: 22 }} />,
        },
        {
            label: 'Orders Breakdown',
            value: String(summary?.totalOrders ?? 0),
            sub:
                (summary?.gemOrders ?? 0) > 0
                    ? `${summary?.monthlyOrders ?? 0} Monthly · ${summary?.annualOrders ?? 0} Annual · ${summary?.gemOrders ?? 0} Gems (${(summary?.totalGemsSold ?? 0).toLocaleString()} gems)`
                    : `${summary?.monthlyOrders ?? 0} Monthly · ${summary?.annualOrders ?? 0} Annual · 0 Gems`,
            color: '#7c3aed',
            icon: <ReceiptLongOutlinedIcon sx={{ fontSize: 22 }} />,
        },
        {
            label: 'Active Pro Users',
            value: String(summary?.activeProUsers ?? 0),
            sub: `${summary?.freeUsers ?? 0} Free users registered`,
            color: PRO_ORANGE,
            icon: <WorkspacePremiumOutlinedIcon sx={{ fontSize: 22 }} />,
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
                            sm: 'repeat(2, 1fr)',
                            lg: 'repeat(4, 1fr)',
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

                {/* Orders Table Card */}
                <Card
                    sx={{
                        borderRadius: 3,
                        border: `1px solid ${alpha(BRAND_BLUE, 0.12)}`,
                        boxShadow: `0 4px 24px ${alpha(BRAND_BLUE, 0.06)}`,
                        overflow: 'hidden',
                    }}
                >
                    {/* Toolbar */}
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
                            placeholder="Search order #, customer name, email, or Chess.com…"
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
                                maxWidth: { md: 420 },
                                bgcolor: 'background.paper',
                                borderRadius: 2,
                                '& .MuiOutlinedInput-notchedOutline': {
                                    borderColor: 'divider',
                                },
                            }}
                        />

                        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                            <FormControl size="small" sx={{ minWidth: 185 }}>
                                <Select
                                    value={selectedMonth}
                                    onChange={(e) => setSelectedMonth(e.target.value)}
                                    displayEmpty
                                    startAdornment={
                                        <InputAdornment position="start" sx={{ mr: 0.5 }}>
                                            <CalendarMonthOutlinedIcon
                                                sx={{ fontSize: 18, color: BRAND_BLUE }}
                                            />
                                        </InputAdornment>
                                    }
                                    inputProps={{ 'aria-label': 'Filter orders by month' }}
                                    sx={{
                                        bgcolor: 'background.paper',
                                        borderRadius: 50,
                                        fontSize: '0.82rem',
                                        fontWeight: 700,
                                        color: selectedMonth === 'ALL' ? 'text.primary' : 'primary.main',
                                        '& .MuiOutlinedInput-notchedOutline': {
                                            borderColor:
                                                selectedMonth === 'ALL'
                                                    ? 'divider'
                                                    : BRAND_BLUE,
                                        },
                                        '&:hover .MuiOutlinedInput-notchedOutline': {
                                            borderColor: BRAND_BLUE,
                                        },
                                        '& .MuiSelect-select': {
                                            py: 0.65,
                                            pl: 0.5,
                                        },
                                    }}
                                >
                                    <MenuItem value="ALL" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                                        All Months
                                    </MenuItem>
                                    {monthOptions.map((ym) => (
                                        <MenuItem
                                            key={ym}
                                            value={ym}
                                            sx={{ fontSize: '0.85rem', fontWeight: ym === selectedMonth ? 700 : 500 }}
                                        >
                                            {formatMonthLabel(ym)}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>

                            {(
                                [
                                    { value: 'ALL', label: 'All Orders' },
                                    { value: 'MONTHLY', label: 'Monthly' },
                                    { value: 'ANNUAL', label: 'Annual' },
                                    { value: 'GEMS', label: 'Mule Gems' },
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

                            <Tooltip title="Refresh orders">
                                <IconButton
                                    size="small"
                                    onClick={() => void loadOrders()}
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
                            ) : orders.length === 0 ? (
                                <Box sx={{ py: 10, px: 3, textAlign: 'center' }}>
                                    <ReceiptLongOutlinedIcon
                                        sx={{ fontSize: 48, color: alpha(BRAND_BLUE, 0.25), mb: 1.5 }}
                                    />
                                    <Typography sx={{ fontWeight: 700, color: 'text.primary', mb: 0.5 }}>
                                        {searchQuery || interval !== 'ALL' || selectedMonth !== 'ALL'
                                            ? selectedMonth !== 'ALL'
                                                ? `No orders found for ${selectedMonthLabel}`
                                                : 'No orders match your filter'
                                            : 'No orders recorded yet'}
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                                        {searchQuery || interval !== 'ALL' || selectedMonth !== 'ALL'
                                            ? 'Try selecting another month, clearing the search, or switching the order filter.'
                                            : 'When players upgrade to Mule Chess Pro or buy Mule Chess Gems, their orders and payment details will appear here.'}
                                    </Typography>
                                    {(searchQuery || interval !== 'ALL' || selectedMonth !== 'ALL') && (
                                        <Button
                                            size="small"
                                            onClick={() => {
                                                setSearchInput('');
                                                setSearchQuery('');
                                                setInterval('ALL');
                                                setSelectedMonth('ALL');
                                            }}
                                            sx={{
                                                textTransform: 'none',
                                                fontWeight: 700,
                                                color: BRAND_BLUE,
                                            }}
                                        >
                                            Show all orders
                                        </Button>
                                    )}
                                </Box>
                            ) : (
                                <Table sx={{ minWidth: 980 }}>
                                    <TableHead>
                                        <TableRow sx={{ bgcolor: 'background.neutral' }}>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Order #</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Customer</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Chess.com / Phone</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Item / Plan</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Amount Paid</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Purchased</TableCell>
                                            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Renews</TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                                                Details
                                            </TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {orders.map((order) => {
                                            const isGems = isGemOrder(order);
                                            const isAnnual = order.billingInterval?.toUpperCase() === 'ANNUAL';
                                            return (
                                                <TableRow
                                                    key={order.id}
                                                    hover
                                                    onClick={() => setSelectedOrder(order)}
                                                    sx={{ cursor: 'pointer' }}
                                                >
                                                    <TableCell>
                                                        <Typography
                                                            variant="body2"
                                                            sx={{ fontWeight: 800, color: 'text.primary', fontFamily: 'monospace' }}
                                                        >
                                                            {order.orderNumber}
                                                        </Typography>
                                                        <Chip
                                                            size="small"
                                                            label={order.status || 'PAID'}
                                                            sx={{
                                                                mt: 0.5,
                                                                height: 20,
                                                                fontSize: '0.68rem',
                                                                fontWeight: 800,
                                                                bgcolor: alpha(SUCCESS_GREEN, 0.12),
                                                                color: SUCCESS_GREEN,
                                                            }}
                                                        />
                                                    </TableCell>

                                                    <TableCell>
                                                        <Stack direction="row" alignItems="center" spacing={1.5}>
                                                            <Avatar
                                                                sx={{
                                                                    width: 34,
                                                                    height: 34,
                                                                    fontSize: '0.78rem',
                                                                    fontWeight: 800,
                                                                    bgcolor: alpha(BRAND_BLUE, 0.12),
                                                                    color: BRAND_BLUE,
                                                                }}
                                                            >
                                                                {initialsOf(order.customerName || order.customerEmail)}
                                                            </Avatar>
                                                            <Box sx={{ minWidth: 0 }}>
                                                                <Typography
                                                                    variant="subtitle2"
                                                                    noWrap
                                                                    sx={{ fontWeight: 700, color: 'text.primary' }}
                                                                >
                                                                    {order.customerName || '—'}
                                                                </Typography>
                                                                <Typography
                                                                    variant="caption"
                                                                    noWrap
                                                                    sx={{ color: 'text.secondary', display: 'block' }}
                                                                >
                                                                    {order.customerEmail}
                                                                </Typography>
                                                            </Box>
                                                        </Stack>
                                                    </TableCell>

                                                    <TableCell>
                                                        <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                                                            {order.chessComUsername || '—'}
                                                        </Typography>
                                                        {order.phoneNumber && (
                                                            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                                                                {order.phoneNumber}
                                                            </Typography>
                                                        )}
                                                    </TableCell>

                                                    <TableCell>
                                                        {isGems ? (
                                                            <>
                                                                <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
                                                                    <Chip
                                                                        size="small"
                                                                        icon={<MuleGemIcon size={14} />}
                                                                        label={`${(order.gemsPurchased ?? 0).toLocaleString()} Mule Gems`}
                                                                        sx={{
                                                                            height: 24,
                                                                            fontWeight: 800,
                                                                            fontSize: '0.72rem',
                                                                            bgcolor: alpha(GEM_CYAN, 0.14),
                                                                            color: '#38bdf8',
                                                                            border: `1px solid ${alpha(GEM_CYAN, 0.32)}`,
                                                                            '& .MuiChip-icon': { ml: 0.75 },
                                                                        }}
                                                                    />
                                                                </Stack>
                                                                <Typography
                                                                    variant="caption"
                                                                    sx={{
                                                                        display: 'block',
                                                                        mt: 0.4,
                                                                        fontWeight: 600,
                                                                        color: 'text.secondary',
                                                                    }}
                                                                >
                                                                    {order.itemName || 'Mule Gems Bundle'}
                                                                </Typography>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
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
                                                                    {order.discountPercent > 0 && (
                                                                        <Chip
                                                                            size="small"
                                                                            label={`${order.discountPercent}% OFF`}
                                                                            sx={{
                                                                                height: 22,
                                                                                fontWeight: 700,
                                                                                fontSize: '0.68rem',
                                                                                bgcolor: alpha(PRO_ORANGE, 0.14),
                                                                                color: PRO_ORANGE,
                                                                                border: `1px solid ${alpha(PRO_ORANGE, 0.35)}`,
                                                                            }}
                                                                        />
                                                                    )}
                                                                    {order.cancelAtPeriodEnd && (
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
                                                                <Typography
                                                                    variant="caption"
                                                                    sx={{
                                                                        display: 'block',
                                                                        mt: 0.4,
                                                                        fontWeight: 600,
                                                                        color: order.cancelAtPeriodEnd
                                                                            ? '#f59e0b'
                                                                            : order.currentlyPro
                                                                              ? '#10b981'
                                                                              : 'text.disabled',
                                                                    }}
                                                                >
                                                                    {order.cancelAtPeriodEnd
                                                                        ? 'Canceled · Active until expiry'
                                                                        : order.currentlyPro
                                                                          ? 'Currently Pro'
                                                                          : 'No longer Pro'}
                                                                </Typography>
                                                                {order.cancelReason && (
                                                                    <Tooltip title={order.cancelReason} arrow>
                                                                        <Typography
                                                                            variant="caption"
                                                                            noWrap
                                                                            sx={{
                                                                                display: 'block',
                                                                                mt: 0.25,
                                                                                maxWidth: 230,
                                                                                color: '#d97706',
                                                                                bgcolor: alpha('#f59e0b', 0.14),
                                                                                border: `1px solid ${alpha('#f59e0b', 0.35)}`,
                                                                                borderRadius: 1,
                                                                                px: 0.75,
                                                                                py: 0.15,
                                                                                fontWeight: 600,
                                                                            }}
                                                                        >
                                                                            Reason: {order.cancelReason}
                                                                        </Typography>
                                                                    </Tooltip>
                                                                )}
                                                            </>
                                                        )}
                                                    </TableCell>

                                                    <TableCell>
                                                        <Typography
                                                            variant="subtitle2"
                                                            sx={{ fontWeight: 800, color: 'text.primary' }}
                                                        >
                                                            {formatMoney(order.amountUsd, order.currency || 'USD')}
                                                        </Typography>
                                                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                                            {order.currency || 'USD'}
                                                        </Typography>
                                                    </TableCell>

                                                    <TableCell>
                                                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                                            {formatDateTime(order.purchasedAt)}
                                                        </Typography>
                                                    </TableCell>

                                                    <TableCell>
                                                        <Typography
                                                            variant="body2"
                                                            sx={{ color: isGems ? 'text.disabled' : 'text.secondary' }}
                                                        >
                                                            {isGems ? 'One-time' : formatDate(order.renewsAt)}
                                                        </Typography>
                                                    </TableCell>

                                                    <TableCell align="right">
                                                        <IconButton
                                                            size="small"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setSelectedOrder(order);
                                                            }}
                                                            aria-label="View order details"
                                                            sx={{ color: BRAND_BLUE }}
                                                        >
                                                            <InfoOutlinedIcon fontSize="small" />
                                                        </IconButton>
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

            {/* Full Order Detail Modal */}
            <Dialog
                open={Boolean(selectedOrder)}
                onClose={() => setSelectedOrder(null)}
                maxWidth="sm"
                fullWidth
                PaperProps={{ sx: { borderRadius: 3 } }}
            >
                {selectedOrder && (
                    <>
                        <DialogTitle sx={{ pb: 1 }}>
                            <Stack direction="row" alignItems="center" justifyContent="space-between">
                                <Box>
                                    <Typography variant="h6" sx={{ fontWeight: 800 }}>
                                        Order {selectedOrder.orderNumber}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                        Purchased {formatDateTime(selectedOrder.purchasedAt)}
                                    </Typography>
                                </Box>
                                <Chip
                                    label={selectedOrder.status || 'PAID'}
                                    size="small"
                                    sx={{
                                        fontWeight: 800,
                                        bgcolor: alpha(SUCCESS_GREEN, 0.12),
                                        color: SUCCESS_GREEN,
                                    }}
                                />
                            </Stack>
                        </DialogTitle>
                        <Divider />
                        <DialogContent>
                            <Stack spacing={1.75} sx={{ pt: 1 }}>
                                {[
                                    ['Customer Name', selectedOrder.customerName || '—'],
                                    ['Email', selectedOrder.customerEmail || '—'],
                                    ['Phone Number', selectedOrder.phoneNumber || '—'],
                                    ['Chess.com Username', selectedOrder.chessComUsername || 'Not linked'],
                                    ...(isGemOrder(selectedOrder)
                                        ? [
                                              ['Purchase Type', 'Mule Chess Gems (One-time)'],
                                              ['Gem Bundle', selectedOrder.itemName || 'Mule Gems'],
                                              [
                                                  'Gems Purchased',
                                                  `${(selectedOrder.gemsPurchased ?? 0).toLocaleString()} Mule Gems`,
                                              ],
                                              [
                                                  'Amount Paid',
                                                  `${formatMoney(selectedOrder.amountUsd, selectedOrder.currency || 'USD')} ${selectedOrder.currency || 'USD'}`,
                                              ],
                                              ['Purchased At', formatDateTime(selectedOrder.purchasedAt)],
                                          ]
                                        : [
                                              ['Plan', selectedOrder.plan || 'PRO'],
                                              [
                                                  'Billing Interval',
                                                  selectedOrder.billingInterval?.toUpperCase() === 'ANNUAL'
                                                      ? 'Annual (Yearly)'
                                                      : 'Monthly',
                                              ],
                                              [
                                                  'Amount Paid',
                                                  `${formatMoney(selectedOrder.amountUsd, selectedOrder.currency || 'USD')} ${selectedOrder.currency || 'USD'}`,
                                              ],
                                              [
                                                  'Discount',
                                                  selectedOrder.discountPercent > 0
                                                      ? `${selectedOrder.discountPercent}%`
                                                      : 'None',
                                              ],
                                              ['Purchased At', formatDateTime(selectedOrder.purchasedAt)],
                                              ['Renews At', formatDate(selectedOrder.renewsAt)],
                                              [
                                                  'Current Plan Status',
                                                  selectedOrder.cancelAtPeriodEnd
                                                      ? 'Canceled · Active Pro until expiry'
                                                      : selectedOrder.currentlyPro
                                                        ? 'Active Pro Subscriber'
                                                        : 'Canceled / Free',
                                              ],
                                              ...(selectedOrder.cancelReason
                                                  ? [['Cancel Reason', selectedOrder.cancelReason]]
                                                  : []),
                                              ...(selectedOrder.canceledAt
                                                  ? [['Canceled At', formatDateTime(selectedOrder.canceledAt)]]
                                                  : []),
                                          ]),
                                    [
                                        'Account Status',
                                        selectedOrder.userActive === false ? 'Inactive' : 'Active',
                                    ],
                                ].map(([label, value]) => (
                                    <Stack
                                        key={label}
                                        direction="row"
                                        justifyContent="space-between"
                                        spacing={2}
                                        sx={{
                                            py: 0.75,
                                            borderBottom: '1px dashed var(--palette-divider)',
                                        }}
                                    >
                                        <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                                            {label}
                                        </Typography>
                                        <Typography
                                            variant="body2"
                                            sx={{ color: 'text.primary', fontWeight: 700, textAlign: 'right' }}
                                        >
                                            {value}
                                        </Typography>
                                    </Stack>
                                ))}
                            </Stack>
                        </DialogContent>
                        <DialogActions sx={{ px: 3, pb: 2 }}>
                            <Button
                                onClick={() => setSelectedOrder(null)}
                                variant="contained"
                                sx={{
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    borderRadius: 2,
                                    bgcolor: BRAND_BLUE,
                                    '&:hover': { bgcolor: '#124578' },
                                }}
                            >
                                Close
                            </Button>
                        </DialogActions>
                    </>
                )}
            </Dialog>
        </DashboardContent>
    );
}
