import { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';

import { toast } from 'react-toastify';
import { getCurrentUser, isUserProSubscribed } from 'src/api';
import {
    getFoundationsRoadmap,
    type FoundationRoadmapResponse,
} from 'src/api/foundations';
import { fetchSrsSummary, SRS_UPDATED_EVENT } from 'src/api/srs';
import {
    computeCourseElo,
    DuolingoCoursePath,
    DuolingoCourseSidebar,
} from 'src/components/course-path';
import {
    claimPathChest,
    getPlayerGemTotals,
    getTierUnlockState,
    unlockTierWithGems,
    loadGemUnlockedTiers,
    claimDailyQuestReward,
    loadClaimedPathChests,
    clearGemUnlockedTiers,
    PATH_CHEST_REWARD_GEMS,
    loadClaimedDailyQuests,
    clearClaimedPathChestsForCourse,
} from 'src/components/gem';
import { ProSubscriptionDialog } from 'src/components/subscription/pro-subscription-dialog';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import { useAppDarkMode } from 'src/utils/app-theme-mode';
import type { PieceColor } from 'src/utils/chess-engine';
import {
    OPENING_TIERS,
    type OpeningLessonItem,
    buildOpeningCoursePlan,
    loadCompletedOpeningLessons,
    saveCompletedOpeningLessons,
    loadBossDefeatedOpeningLessons,
} from 'src/utils/opening-curriculum';
import { OpeningBookExplorer } from './opening-book-explorer';

const BRAND_BLUE = '#175195';

type CourseTab = 'course' | 'variations';

type OpeningCourseViewProps = {
    color: PieceColor;
    openingName: string;
};

export function OpeningCourseView({ color, openingName }: OpeningCourseViewProps) {
    const router = useRouter();
    const [searchParams] = useSearchParams();
    const user = getCurrentUser();
    const { darkMode } = useAppDarkMode();

    const tierParam = searchParams.get('tier');
    const [activeTab, setActiveTab] = useState<CourseTab>('course');
    const [tierIdx, setTierIdx] = useState(() => {
        if (!tierParam) return 0;
        const idx = OPENING_TIERS.findIndex((t) => t.id === tierParam);
        return idx >= 0 ? idx : 0;
    });

    useEffect(() => {
        if (!tierParam) return;
        const idx = OPENING_TIERS.findIndex((t) => t.id === tierParam);
        if (idx >= 0) setTierIdx(idx);
    }, [tierParam]);

    const [isPro, setIsPro] = useState<boolean>(() => isUserProSubscribed());
    const [upgradeOpen, setUpgradeOpen] = useState(false);
    const [roadmap, setRoadmap] = useState<FoundationRoadmapResponse | null>(null);

    const courseKey = `opening:${color}:${openingName}`;
    const [completedIds, setCompletedIds] = useState<Set<string>>(() =>
        loadCompletedOpeningLessons(user?.userId, color, openingName)
    );
    const [bossDefeatedIds, setBossDefeatedIds] = useState<Set<string>>(() =>
        loadBossDefeatedOpeningLessons(user?.userId, color, openingName)
    );
    const [gemUnlockedTiers, setGemUnlockedTiers] = useState<Set<string>>(() =>
        loadGemUnlockedTiers(user?.userId, courseKey)
    );
    const [claimedChests, setClaimedChests] = useState<Set<string>>(() =>
        loadClaimedPathChests(user?.userId)
    );
    const [claimedQuests, setClaimedQuests] = useState<Record<string, number>>(() =>
        loadClaimedDailyQuests(user?.userId)
    );
    const [srsDueCount, setSrsDueCount] = useState(0);
    const [gemTick, setGemTick] = useState(0);

    useEffect(() => {
        setCompletedIds(loadCompletedOpeningLessons(user?.userId, color, openingName));
        setBossDefeatedIds(loadBossDefeatedOpeningLessons(user?.userId, color, openingName));
        setGemUnlockedTiers(loadGemUnlockedTiers(user?.userId, courseKey));
        setClaimedChests(loadClaimedPathChests(user?.userId));
        setClaimedQuests(loadClaimedDailyQuests(user?.userId));
    }, [user?.userId, color, openingName, courseKey]);

    useEffect(() => {
        const syncPro = () => setIsPro(isUserProSubscribed());
        const syncGems = () => {
            setCompletedIds(loadCompletedOpeningLessons(user?.userId, color, openingName));
            setGemUnlockedTiers(loadGemUnlockedTiers(user?.userId, courseKey));
            setClaimedChests(loadClaimedPathChests(user?.userId));
            setClaimedQuests(loadClaimedDailyQuests(user?.userId));
            setGemTick((t) => t + 1);
        };
        window.addEventListener('current-user-updated', syncPro);
        window.addEventListener('mule-gems-updated', syncGems);
        return () => {
            window.removeEventListener('current-user-updated', syncPro);
            window.removeEventListener('mule-gems-updated', syncGems);
        };
    }, [user?.userId, color, openingName, courseKey]);

    useEffect(() => {
        let cancelled = false;
        const normalizedTopic = openingName.trim().toLowerCase();
        const loadSrs = () => {
            fetchSrsSummary()
                .then((summary) => {
                    if (cancelled) return;
                    const match = summary.byOpening.find(
                        (o) =>
                            o.courseType === 'opening' &&
                            o.color === color &&
                            o.topicKey.toLowerCase() === normalizedTopic
                    );
                    setSrsDueCount(match?.dueCount ?? 0);
                })
                .catch(() => null);
        };
        loadSrs();
        window.addEventListener(SRS_UPDATED_EVENT, loadSrs);
        return () => {
            cancelled = true;
            window.removeEventListener(SRS_UPDATED_EVENT, loadSrs);
        };
    }, [color, openingName]);

    useEffect(() => {
        let cancelled = false;
        const loadRoadmap = () => {
            getFoundationsRoadmap()
                .then((data) => {
                    if (!cancelled) setRoadmap(data);
                })
                .catch(() => {
                    // Optional streak card
                });
        };
        loadRoadmap();
        window.addEventListener('mule-streak-updated', loadRoadmap);
        return () => {
            cancelled = true;
            window.removeEventListener('mule-streak-updated', loadRoadmap);
        };
    }, []);

    // 100% Universal curated curriculum — identical for every player
    const course = useMemo(
        () => buildOpeningCoursePlan(openingName, color, []),
        [openingName, color]
    );

    const currentTierEntry = course.tiers[tierIdx] ?? course.tiers[0];
    const nextTierEntry = course.tiers[tierIdx + 1] ?? null;
    const currentUnlock = getTierUnlockState(
        course.tiers,
        tierIdx,
        completedIds,
        isPro,
        gemUnlockedTiers
    );
    const walletGems = useMemo(
        () => getPlayerGemTotals(user?.userId, roadmap?.totalXp ?? 0).totalGems,
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [user?.userId, roadmap?.totalXp, gemTick, completedIds]
    );

    const totalPositionsInTier = currentTierEntry.lessons.reduce(
        (sum, l) => sum + l.steps.length,
        0
    );
    const discoveredPositions = currentTierEntry.lessons.reduce(
        (sum, l) => (completedIds.has(l.id) ? sum + l.steps.length : sum),
        0
    );
    const tierPct =
        totalPositionsInTier > 0
            ? Math.round((discoveredPositions / totalPositionsInTier) * 100)
            : 0;

    const totalLessonsInCourse = course.tiers.reduce((sum, t) => sum + t.lessons.length, 0);
    const completedCountInTier = currentTierEntry.lessons.filter((l) => completedIds.has(l.id)).length;
    const bossDefeatedInTier = currentTierEntry.lessons.filter((l) => bossDefeatedIds.has(l.id)).length;
    const claimedChestsInCourse = useMemo(() => {
        const prefix = `${courseKey}:`.toLowerCase();
        return Array.from(claimedChests).filter((id) => id.toLowerCase().startsWith(prefix)).length;
    }, [claimedChests, courseKey]);

    const courseElo = useMemo(
        () =>
            computeCourseElo({
                completedCount: completedIds.size,
                totalLessons: totalLessonsInCourse,
                bossDefeatedCount: bossDefeatedIds.size,
                claimedChestsCount: claimedChestsInCourse,
            }),
        [completedIds.size, totalLessonsInCourse, bossDefeatedIds.size, claimedChestsInCourse]
    );

    const handleClaimQuest = (questKey: string, rewardGems: number, title: string) => {
        const { claimed, newlyClaimed } = claimDailyQuestReward(user?.userId, questKey, rewardGems);
        setClaimedQuests(claimed);
        if (newlyClaimed) {
            toast.success(`Quest "${title}" completed! +${rewardGems} Mule Gems!`);
        }
    };

    const nextPlayableLesson =
        currentTierEntry.lessons.find((l) => !completedIds.has(l.id)) ??
        currentTierEntry.lessons[0];

    const handleResetProgress = () => {
        const empty = new Set<string>();
        setCompletedIds(empty);
        saveCompletedOpeningLessons(user?.userId, color, openingName, empty);
        setGemUnlockedTiers(clearGemUnlockedTiers(user?.userId, courseKey));
        setClaimedChests(clearClaimedPathChestsForCourse(user?.userId, `${courseKey}:`));
    };

    const handleClaimChest = (chestId: string) => {
        const { claimed, newlyClaimed } = claimPathChest(user?.userId, chestId);
        setClaimedChests(claimed);
        if (newlyClaimed) {
            toast.success(`Treasure Chest opened! +${PATH_CHEST_REWARD_GEMS} Mule Gems added!`);
        }
    };

    const handleJumpToTier = (idx: number) => {
        setTierIdx(idx);
        const tier = OPENING_TIERS[idx];
        if (!tier) return;
        const el = document.getElementById(`opening-unit-${tier.id}`);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    const handleUnlockTierWithGems = (targetTierIdx: number) => {
        const unlock = getTierUnlockState(
            course.tiers,
            targetTierIdx,
            completedIds,
            isPro,
            gemUnlockedTiers
        );
        if (unlock.needsPro) {
            setTierIdx(targetTierIdx);
            setUpgradeOpen(true);
            return;
        }
        if (walletGems < unlock.missingGems) {
            router.push('/gems');
            return;
        }
        const updated = unlockTierWithGems(
            user?.userId,
            courseKey,
            unlock.tierId,
            unlock.missingGems
        );
        setGemUnlockedTiers(updated);
        toast.success(`Unlocked ${unlock.tierName} with ${unlock.missingGems} Mule Gems!`);
    };

    const handleLessonClick = (
        lesson: OpeningLessonItem,
        launchMode?: 'explain' | 'training' | 'boss',
        overrideTierIdx?: number
    ) => {
        const targetIdx =
            overrideTierIdx ?? OPENING_TIERS.findIndex((t) => t.id === lesson.tierId);
        const unlock = getTierUnlockState(
            course.tiers,
            targetIdx >= 0 ? targetIdx : tierIdx,
            completedIds,
            isPro,
            gemUnlockedTiers
        );
        if (unlock.needsPro) {
            setTierIdx(targetIdx >= 0 ? targetIdx : tierIdx);
            setUpgradeOpen(true);
            return;
        }
        if (unlock.needsGems) {
            toast.info(
                `Unlock ${unlock.tierName} using ${unlock.missingGems} Mule Gems from your balance.`
            );
            return;
        }
        const modeQuery = launchMode && launchMode !== 'explain' ? `?mode=${launchMode}` : '';
        router.push(
            `/openings/${color}/${encodeURIComponent(openingName)}/lesson/${encodeURIComponent(lesson.id)}${modeQuery}`
        );
    };

    const handlePlayMentorBoss = () => {
        const bossLesson =
            currentTierEntry.lessons.find((l) => l.kind === 'boss') ??
            nextPlayableLesson ??
            currentTierEntry.lessons[0];
        if (bossLesson) {
            handleLessonClick(bossLesson, 'boss');
        }
    };

    const handleOpenSrsReview = () => {
        const qs = new URLSearchParams({
            courseType: 'opening',
            color,
            topic: openingName,
        });
        router.push(`/openings/review?${qs.toString()}`);
    };

    const handleTrainVariationFromBook = (variationName: string, lineIndex: number) => {
        const targetTierIdx = Math.min(OPENING_TIERS.length - 1, Math.floor(lineIndex / 4));
        const tierEntry = course.tiers[targetTierIdx] ?? course.tiers[0];
        const targetLesson =
            tierEntry.lessons.find((l) => l.title.startsWith(variationName)) ??
            tierEntry.lessons[lineIndex % tierEntry.lessons.length] ??
            tierEntry.lessons[0];

        const unlockState = getTierUnlockState(
            course.tiers,
            targetTierIdx,
            completedIds,
            isPro,
            gemUnlockedTiers
        );
        if (unlockState.needsPro) {
            setTierIdx(targetTierIdx);
            setActiveTab('course');
            setUpgradeOpen(true);
            return;
        }
        if (unlockState.needsGems) {
            setTierIdx(targetTierIdx);
            setActiveTab('course');
            toast.info(
                `Unlock ${unlockState.tierName} with ${unlockState.missingGems} Mule Gems to train "${variationName}".`
            );
            return;
        }
        if (targetLesson) {
            router.push(
                `/openings/${color}/${encodeURIComponent(openingName)}/lesson/${encodeURIComponent(targetLesson.id)}`
            );
        }
    };

    const cardBg = darkMode ? '#1a2b34' : '#ffffff';
    const cardBorder = darkMode ? '#2b3f4b' : '#e5e9f0';
    const textPrimary = darkMode ? '#f8fafc' : '#0f172a';
    const textSecondary = darkMode ? '#94a3b8' : '#64748b';

    return (
        <DashboardContent maxWidth="lg" sx={{ pb: 8 }}>
            <Box sx={{ maxWidth: 1120, mx: 'auto', width: '100%' }}>
                {/* Top Course Header & Tabs */}
                <Paper
                    elevation={0}
                    sx={{
                        mb: 2.5,
                        px: { xs: 2, sm: 2.5 },
                        py: 1.75,
                        borderRadius: 3.5,
                        bgcolor: cardBg,
                        border: `1px solid ${cardBorder}`,
                        boxShadow: darkMode
                            ? '0 6px 20px rgba(0, 0, 0, 0.35)'
                            : '0 4px 18px -8px rgba(15, 23, 42, 0.05)',
                    }}
                >
                    <Stack
                        direction={{ xs: 'column', md: 'row' }}
                        alignItems={{ xs: 'flex-start', md: 'center' }}
                        justifyContent="space-between"
                        spacing={2}
                    >
                        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ minWidth: 0 }}>
                            <Button
                                size="small"
                                startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 17 }} />}
                                onClick={() => router.push(`/openings?color=${color}`)}
                                sx={{
                                    px: 1.5,
                                    py: 0.65,
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    bgcolor: darkMode ? '#131f24' : '#f8fafc',
                                    border: `1px solid ${cardBorder}`,
                                    color: darkMode ? '#cbd5e1' : '#334155',
                                    flexShrink: 0,
                                    '&:hover': {
                                        bgcolor: darkMode
                                            ? '#243a47'
                                            : alpha(BRAND_BLUE, 0.06),
                                        color: darkMode ? '#38bdf8' : BRAND_BLUE,
                                    },
                                }}
                            >
                                Openings
                            </Button>

                            <Box sx={{ minWidth: 0 }}>
                                <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
                                    <Typography
                                        variant="h5"
                                        noWrap
                                        sx={{ fontWeight: 800, color: textPrimary, lineHeight: 1.2 }}
                                    >
                                        {openingName}
                                    </Typography>
                                    <Chip
                                        size="small"
                                        label={color === 'w' ? 'As White' : 'As Black'}
                                        sx={{
                                            height: 22,
                                            fontWeight: 700,
                                            fontSize: '0.7rem',
                                            bgcolor:
                                                color === 'w'
                                                    ? darkMode
                                                        ? '#243642'
                                                        : '#f1f5f9'
                                                    : '#0f172a',
                                            color:
                                                color === 'w'
                                                    ? darkMode
                                                        ? '#f8fafc'
                                                        : '#334155'
                                                    : '#ffffff',
                                        }}
                                    />
                                    {course.bookFamily && (
                                        <Chip
                                            size="small"
                                            label={`${course.bookFamily.ecoRange} · ${course.bookFamily.signatureMoves}`}
                                            sx={{
                                                height: 22,
                                                fontWeight: 700,
                                                fontSize: '0.7rem',
                                                fontFamily:
                                                    'ui-monospace, SFMono-Regular, Menlo, monospace',
                                                bgcolor: darkMode
                                                    ? alpha('#38bdf8', 0.14)
                                                    : alpha(BRAND_BLUE, 0.08),
                                                color: darkMode ? '#38bdf8' : BRAND_BLUE,
                                            }}
                                        />
                                    )}
                                </Stack>
                            </Box>
                        </Stack>

                        {/* Course | Book Explorer Switcher */}
                        <Stack
                            direction="row"
                            spacing={0.5}
                            sx={{
                                p: 0.5,
                                borderRadius: 2.5,
                                bgcolor: darkMode ? '#131f24' : '#f1f5f9',
                                border: `1px solid ${cardBorder}`,
                                flexShrink: 0,
                            }}
                        >
                            {(
                                [
                                    { key: 'course', label: 'Course' },
                                    {
                                        key: 'variations',
                                        label: `Book Explorer (${course.bookLines.length})`,
                                    },
                                ] as Array<{ key: CourseTab; label: string }>
                            ).map((tab) => {
                                const active = activeTab === tab.key;
                                return (
                                    <Box
                                        key={tab.key}
                                        component="button"
                                        type="button"
                                        onClick={() => setActiveTab(tab.key)}
                                        sx={{
                                            px: 1.75,
                                            py: 0.7,
                                            borderRadius: 2,
                                            border: 'none',
                                            cursor: 'pointer',
                                            fontWeight: 700,
                                            fontSize: '0.8rem',
                                            bgcolor: active
                                                ? darkMode
                                                    ? '#243a47'
                                                    : '#ffffff'
                                                : 'transparent',
                                            color: active ? textPrimary : textSecondary,
                                            boxShadow: active
                                                ? '0 2px 6px rgba(15, 23, 42, 0.12)'
                                                : 'none',
                                            transition: 'all 140ms ease',
                                        }}
                                    >
                                        {tab.label}
                                    </Box>
                                );
                            })}
                        </Stack>
                    </Stack>
                </Paper>

                {/* Main Two-Column Course Layout */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 320px' },
                        gap: { xs: 3, lg: 3.5 },
                        alignItems: 'start',
                    }}
                >
                    {/* LEFT / MAIN COLUMN: ALL 10 Units Displayed Continuously */}
                    <Box sx={{ minWidth: 0 }}>
                        {activeTab === 'course' && (
                            <Stack spacing={3}>
                                {course.tiers.map((tierEntry, idx) => {
                                    const unlock = getTierUnlockState(
                                        course.tiers,
                                        idx,
                                        completedIds,
                                        isPro,
                                        gemUnlockedTiers
                                    );
                                    return (
                                        <Box
                                            key={tierEntry.meta.id}
                                            id={`opening-unit-${tierEntry.meta.id}`}
                                            sx={{ scrollMarginTop: 92 }}
                                        >
                                            <DuolingoCoursePath
                                                courseKey={courseKey}
                                                topicName={openingName}
                                                color={color}
                                                tier={tierEntry.meta}
                                                tierIdx={idx}
                                                lessons={tierEntry.lessons}
                                                completedIds={completedIds}
                                                bossDefeatedIds={bossDefeatedIds}
                                                claimedChests={claimedChests}
                                                currentUnlock={unlock}
                                                walletGems={walletGems}
                                                srsDueCount={srsDueCount}
                                                supportsBossBattle
                                                darkCanvas={darkMode}
                                                onStartLesson={(lesson, mode) =>
                                                    handleLessonClick(lesson, mode, idx)
                                                }
                                                onClaimChest={handleClaimChest}
                                                onOpenSrsReview={handleOpenSrsReview}
                                                onUpgradePro={() => {
                                                    setTierIdx(idx);
                                                    setUpgradeOpen(true);
                                                }}
                                                onGoToPreviousTier={() =>
                                                    handleJumpToTier(unlock.previousTierIdx)
                                                }
                                                onUnlockWithGems={() =>
                                                    handleUnlockTierWithGems(idx)
                                                }
                                                onBuyMoreGems={() => router.push('/gems')}
                                            />
                                        </Box>
                                    );
                                })}
                            </Stack>
                        )}

                        {activeTab === 'variations' && (
                            <OpeningBookExplorer
                                openingName={openingName}
                                color={color}
                                bookLines={course.bookLines}
                                onTrainVariation={handleTrainVariationFromBook}
                            />
                        )}
                    </Box>

                    {/* RIGHT STICKY SIDEBAR (Duolingo Chess HUD + Sparring + Quests) */}
                    <DuolingoCourseSidebar
                        topicName={openingName}
                        currentTier={currentTierEntry.meta}
                        nextTier={nextTierEntry?.meta ?? null}
                        tierIdx={tierIdx}
                        totalTiers={OPENING_TIERS.length}
                        currentUnlock={currentUnlock}
                        walletGems={walletGems}
                        courseElo={courseElo}
                        isPro={isPro}
                        roadmap={roadmap}
                        discoveredPositions={discoveredPositions}
                        totalPositionsInTier={totalPositionsInTier}
                        tierPct={tierPct}
                        completedCountInTier={completedCountInTier}
                        totalLessonsInTier={currentTierEntry.lessons.length}
                        bossDefeatedInTier={bossDefeatedInTier}
                        totalCompletedInCourse={completedIds.size}
                        claimedChestsInCourse={claimedChestsInCourse}
                        claimedQuests={claimedQuests}
                        srsDueCount={srsDueCount}
                        supportsBossBattle
                        nextPlayableLesson={nextPlayableLesson ?? null}
                        darkCanvas={darkMode}
                        onSelectTierIdx={handleJumpToTier}
                        onPlayMentorBoss={handlePlayMentorBoss}
                        onOpenSrsReview={handleOpenSrsReview}
                        onOpenPuzzles={() => router.push('/puzzles')}
                        onOpenBookExplorer={() => setActiveTab('variations')}
                        onClaimQuest={handleClaimQuest}
                        onStartTraining={() =>
                            nextPlayableLesson && handleLessonClick(nextPlayableLesson)
                        }
                        onUpgradePro={() => setUpgradeOpen(true)}
                        onUnlockWithGems={() => handleUnlockTierWithGems(tierIdx)}
                        onResetProgress={handleResetProgress}
                    />
                </Box>
            </Box>

            <ProSubscriptionDialog
                open={upgradeOpen}
                onClose={() => setUpgradeOpen(false)}
                highlightTierName={currentTierEntry.meta.name}
                openingName={openingName}
                onUpgraded={() => setIsPro(true)}
            />
        </DashboardContent>
    );
}
