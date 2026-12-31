import { useRef, useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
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
import {
    getPlayerOpeningCmsPlan,
    type PlayerOpeningPlanResponse,
} from 'src/api/opening-cms';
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
    claimCourseLessonGems,
    loadClaimedPathChests,
    PATH_CHEST_REWARD_GEMS,
    loadClaimedDailyQuests,
    loadCompletedMemoryReviews,
    recordCourseLessonGemRewards,
    loadClaimedLessonIdsForCourse,
    clearClaimedPathChestsForCourse,
    clearCompletedMemoryReviewsForCourse,
} from 'src/components/gem';
import { ProSubscriptionDialog } from 'src/components/subscription/pro-subscription-dialog';
import { DashboardContent } from 'src/layouts/dashboard';
import { useRouter } from 'src/routes/hooks';
import { useAppDarkMode } from 'src/utils/app-theme-mode';
import type { PieceColor } from 'src/utils/chess-engine';
import { translateTierName } from 'src/utils/chess-i18n';
import { useAppLanguage } from 'src/utils/i18n';
import type { OpeningLessonItem } from 'src/utils/opening-curriculum';
import {
    getPhaseTiers,
    type PhaseKind,
    buildPhaseCoursePlan,
    loadCompletedPhaseLessons,
    saveCompletedPhaseLessons,
    applyCmsConfigToPhaseCourse,
} from 'src/utils/phase-curriculum';
import { useTranslatedText } from 'src/utils/use-translated-text';

const BRAND_BLUE = '#175195';

type PhaseCourseViewProps = {
    phase: PhaseKind;
    color: PieceColor;
    topicName: string;
};

export function PhaseCourseView({ phase, color, topicName }: PhaseCourseViewProps) {
    const router = useRouter();
    const { lang, pick } = useAppLanguage();
    const [searchParams] = useSearchParams();
    const user = getCurrentUser();
    const { darkMode } = useAppDarkMode();

    const phaseLabel =
        phase === 'middlegame'
            ? pick('Middlegame', 'Medio Juego', 'Meio-Jogo')
            : pick('Endgame', 'Finales', 'Final');
    const phaseBase = `/${phase}`;
    const phaseTiers = getPhaseTiers(phase);

    const tierParam = searchParams.get('tier');
    const [tierIdx, setTierIdx] = useState(() => {
        if (!tierParam) return 0;
        const idx = phaseTiers.findIndex((t) => t.id === tierParam);
        return idx >= 0 ? idx : 0;
    });

    useEffect(() => {
        if (!tierParam) return;
        const idx = phaseTiers.findIndex((t) => t.id === tierParam);
        if (idx >= 0) setTierIdx(idx);
    }, [tierParam, phaseTiers]);

    const [isPro, setIsPro] = useState<boolean>(() => isUserProSubscribed());
    const [upgradeOpen, setUpgradeOpen] = useState(false);
    const [roadmap, setRoadmap] = useState<FoundationRoadmapResponse | null>(null);
    const [cmsPlan, setCmsPlan] = useState<PlayerOpeningPlanResponse | null>(null);
    const [cmsLoaded, setCmsLoaded] = useState(false);
    const autoPositionedKeyRef = useRef<string | null>(null);
    const scrollLockUntilRef = useRef<number>(0);

    useEffect(() => {
        let cancelled = false;
        setCmsLoaded(false);
        const cmsSection = phase === 'middlegame' ? 'MIDDLEGAME' : 'ENDGAME';
        getPlayerOpeningCmsPlan({ section: cmsSection, openingName: topicName })
            .then((res) => {
                if (!cancelled) setCmsPlan(res);
            })
            .catch(() => {
                if (!cancelled) setCmsPlan(null);
            })
            .finally(() => {
                if (!cancelled) setCmsLoaded(true);
            });
        return () => {
            cancelled = true;
        };
    }, [phase, topicName]);

    const courseKey = `${phase}:${color}:${topicName}`;
    const [completedIds, setCompletedIds] = useState<Set<string>>(() =>
        loadCompletedPhaseLessons(user?.userId, phase, color, topicName)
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
    const [completedMemoryReviews, setCompletedMemoryReviews] = useState<Set<string>>(() =>
        loadCompletedMemoryReviews(user?.userId)
    );
    const [claimedLessonIds, setClaimedLessonIds] = useState<Set<string>>(() =>
        loadClaimedLessonIdsForCourse(user?.userId, courseKey)
    );
    const [srsDueCount, setSrsDueCount] = useState(0);
    const [srsTotalCount, setSrsTotalCount] = useState(0);
    const [gemTick, setGemTick] = useState(0);

    useEffect(() => {
        setCompletedIds(loadCompletedPhaseLessons(user?.userId, phase, color, topicName));
        setGemUnlockedTiers(loadGemUnlockedTiers(user?.userId, courseKey));
        setClaimedChests(loadClaimedPathChests(user?.userId));
        setClaimedQuests(loadClaimedDailyQuests(user?.userId));
        setCompletedMemoryReviews(loadCompletedMemoryReviews(user?.userId));
        setClaimedLessonIds(loadClaimedLessonIdsForCourse(user?.userId, courseKey));
    }, [user?.userId, phase, color, topicName, courseKey]);

    useEffect(() => {
        const syncPro = () => setIsPro(isUserProSubscribed());
        const syncGems = () => {
            setCompletedIds(loadCompletedPhaseLessons(user?.userId, phase, color, topicName));
            setGemUnlockedTiers(loadGemUnlockedTiers(user?.userId, courseKey));
            setClaimedChests(loadClaimedPathChests(user?.userId));
            setClaimedQuests(loadClaimedDailyQuests(user?.userId));
            setCompletedMemoryReviews(loadCompletedMemoryReviews(user?.userId));
            setClaimedLessonIds(loadClaimedLessonIdsForCourse(user?.userId, courseKey));
            setGemTick((t) => t + 1);
        };
        window.addEventListener('current-user-updated', syncPro);
        window.addEventListener('mule-gems-updated', syncGems);
        return () => {
            window.removeEventListener('current-user-updated', syncPro);
            window.removeEventListener('mule-gems-updated', syncGems);
        };
    }, [user?.userId, phase, color, topicName, courseKey]);

    useEffect(() => {
        let cancelled = false;
        const normalizedTopic = topicName.trim().toLowerCase();
        const loadSrs = () => {
            fetchSrsSummary()
                .then((summary) => {
                    if (cancelled) return;
                    const match = summary.byOpening.find(
                        (o) =>
                            o.courseType === phase &&
                            o.color === color &&
                            o.topicKey.toLowerCase() === normalizedTopic
                    );
                    setSrsDueCount(match?.dueCount ?? 0);
                    setSrsTotalCount(match?.totalCount ?? 0);
                })
                .catch(() => null);
        };
        loadSrs();
        window.addEventListener(SRS_UPDATED_EVENT, loadSrs);
        return () => {
            cancelled = true;
            window.removeEventListener(SRS_UPDATED_EVENT, loadSrs);
        };
    }, [phase, color, topicName]);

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

    // Dynamically driven by Manager CMS configuration (falling back to curated curriculum)
    const course = useMemo(() => {
        const base = buildPhaseCoursePlan(phase, topicName, color, []);
        return applyCmsConfigToPhaseCourse(base, cmsPlan, color);
    }, [phase, topicName, color, cmsPlan]);

    const localizedTopicName = useTranslatedText(course.topicName);
    const localizedCourseTag = useTranslatedText(course.tag);

    // Auto-select & scroll straight to the active unit (first incomplete unit, or requested ?tier=)
    useEffect(() => {
        if (!cmsLoaded || course.tiers.length === 0) return;
        const positionKey = `${courseKey}:${tierParam ?? ''}`;
        if (autoPositionedKeyRef.current === positionKey) return;
        autoPositionedKeyRef.current = positionKey;

        let targetIdx = 0;
        if (tierParam) {
            const idx = course.tiers.findIndex((t) => t.meta.id === tierParam);
            targetIdx = idx >= 0 ? idx : 0;
        } else {
            const courseReviewKey = `${courseKey}:srs-review`.toLowerCase();
            const firstIncompleteIdx = course.tiers.findIndex((t) => {
                if (t.lessons.length === 0) return true;
                const allLessonsDone = t.lessons.every((l) => completedIds.has(l.id));
                if (!allLessonsDone) return true;
                const reviewNodeKey = `${courseKey}:${t.meta.id}:srs-review`.toLowerCase();
                const reviewDone =
                    completedMemoryReviews.has(reviewNodeKey) ||
                    completedMemoryReviews.has(courseReviewKey) ||
                    (srsDueCount === 0 && srsTotalCount > 0);
                return !reviewDone;
            });
            targetIdx = firstIncompleteIdx >= 0 ? firstIncompleteIdx : course.tiers.length - 1;
        }

        setTierIdx(targetIdx);
        if (targetIdx > 0) {
            const targetTierId = course.tiers[targetIdx]?.meta.id;
            if (targetTierId) {
                scrollLockUntilRef.current = Date.now() + 800;
                window.requestAnimationFrame(() => {
                    const el = document.getElementById(`phase-unit-${targetTierId}`);
                    if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                });
            }
        }
    }, [
        cmsLoaded,
        course.tiers,
        courseKey,
        tierParam,
        completedIds,
        completedMemoryReviews,
        srsDueCount,
        srsTotalCount,
    ]);

    // Scroll-spy: update the sticky right sidebar as the user scrolls past each unit
    useEffect(() => {
        if (!cmsLoaded || course.tiers.length === 0) return undefined;
        let rafId: number | null = null;

        const detectVisibleUnit = () => {
            rafId = null;
            if (Date.now() < scrollLockUntilRef.current) return;

            const anchorY = 200;
            let activeIdx = 0;
            for (let i = 0; i < course.tiers.length; i += 1) {
                const el = document.getElementById(`phase-unit-${course.tiers[i].meta.id}`);
                if (!el) continue;
                const rect = el.getBoundingClientRect();
                if (rect.top <= anchorY) {
                    activeIdx = i;
                } else {
                    break;
                }
            }
            setTierIdx((prev) => (prev === activeIdx ? prev : activeIdx));
        };

        const onScroll = () => {
            if (rafId === null) {
                rafId = window.requestAnimationFrame(detectVisibleUnit);
            }
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            if (rafId !== null) window.cancelAnimationFrame(rafId);
        };
    }, [cmsLoaded, course.tiers]);

    useEffect(() => {
        if (completedIds.size === 0) return;
        const rewards: Record<string, number> = {};
        for (const tierEntry of course.tiers) {
            for (const item of tierEntry.lessons) {
                if (completedIds.has(item.id) && item.xpReward > 0) {
                    rewards[item.id] = item.xpReward;
                }
            }
        }
        recordCourseLessonGemRewards(user?.userId, rewards);
    }, [course.tiers, completedIds, user?.userId]);

    const safeTierIdx = Math.min(tierIdx, Math.max(0, course.tiers.length - 1));
    const currentTierEntry = course.tiers[safeTierIdx] ?? course.tiers[0];
    const nextTierEntry = course.tiers[safeTierIdx + 1] ?? null;
    const currentUnlock = getTierUnlockState(
        course.tiers,
        safeTierIdx,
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
    const totalGemsInTier = currentTierEntry.lessons.reduce((sum, l) => sum + (l.xpReward || 0), 0);
    const earnedGemsInTier = currentTierEntry.lessons.reduce(
        (sum, l) =>
            completedIds.has(l.id) || claimedLessonIds.has(l.id) ? sum + (l.xpReward || 0) : sum,
        0
    );
    const emptyBossSet = useMemo(() => new Set<string>(), []);
    const claimedChestsInCourse = useMemo(() => {
        const prefix = `${courseKey}:`.toLowerCase();
        return Array.from(claimedChests).filter((id) => id.toLowerCase().startsWith(prefix)).length;
    }, [claimedChests, courseKey]);

    const courseElo = useMemo(
        () =>
            computeCourseElo({
                completedCount: completedIds.size,
                totalLessons: totalLessonsInCourse,
                bossDefeatedCount: 0,
                claimedChestsCount: claimedChestsInCourse,
            }),
        [completedIds.size, totalLessonsInCourse, claimedChestsInCourse]
    );

    const handleClaimQuest = (questKey: string, rewardGems: number, title: string) => {
        const { claimed, newlyClaimed } = claimDailyQuestReward(user?.userId, questKey, rewardGems);
        setClaimedQuests(claimed);
        if (newlyClaimed) {
            toast.success(
                pick(
                    `Quest "${title}" completed! +${rewardGems} Mule Gems!`,
                    `¡Misión "${title}" completada! +${rewardGems} Gemas Mule!`,
                    `Missão "${title}" concluída! +${rewardGems} Mule Gems!`
                )
            );
        }
    };

    const nextPlayableLesson =
        currentTierEntry.lessons.find((l) => !completedIds.has(l.id)) ??
        currentTierEntry.lessons[0];

    const handleResetProgress = () => {
        // Lock in one-time gem rewards for all previously completed lessons before resetting
        const earnedSnapshot: Record<string, number> = {};
        for (const tierEntry of course.tiers) {
            for (const item of tierEntry.lessons) {
                if (completedIds.has(item.id) && item.xpReward > 0) {
                    earnedSnapshot[item.id] = item.xpReward;
                }
            }
        }
        claimCourseLessonGems(user?.userId, courseKey, earnedSnapshot);
        setClaimedLessonIds(loadClaimedLessonIdsForCourse(user?.userId, courseKey));

        const empty = new Set<string>();
        setCompletedIds(empty);
        saveCompletedPhaseLessons(user?.userId, phase, color, topicName, empty);
        setClaimedChests(clearClaimedPathChestsForCourse(user?.userId, `${courseKey}:`));
        setCompletedMemoryReviews(
            clearCompletedMemoryReviewsForCourse(user?.userId, `${courseKey}:`)
        );
        handleJumpToTier(0);
    };

    const handleClaimChest = (chestId: string) => {
        const { claimed, newlyClaimed } = claimPathChest(user?.userId, chestId);
        setClaimedChests(claimed);
        if (newlyClaimed) {
            toast.success(
                pick(
                    `Treasure Chest opened! +${PATH_CHEST_REWARD_GEMS} Mule Gems added!`,
                    `¡Cofre del tesoro abierto! +${PATH_CHEST_REWARD_GEMS} Gemas Mule añadidas!`,
                    `Baú do tesouro aberto! +${PATH_CHEST_REWARD_GEMS} Mule Gems adicionadas!`
                )
            );
        }
    };

    const handleJumpToTier = (idx: number) => {
        setTierIdx(idx);
        const tier = course.tiers[idx]?.meta ?? phaseTiers[idx];
        if (!tier) return;
        scrollLockUntilRef.current = Date.now() + 750;
        const el = document.getElementById(`phase-unit-${tier.id}`);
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
        toast.success(
            pick(
                `Unlocked ${unlock.tierName} with ${unlock.missingGems} Mule Gems!`,
                `¡Desbloqueaste ${translateTierName(unlock.tierId, lang)} con ${unlock.missingGems} Gemas Mule!`,
                `Você desbloqueou ${translateTierName(unlock.tierId, lang)} com ${unlock.missingGems} Mule Gems!`
            )
        );
    };

    const handleLessonClick = (
        lesson: OpeningLessonItem,
        launchMode?: 'explain' | 'training' | 'boss',
        overrideTierIdx?: number
    ) => {
        const targetIdx =
            overrideTierIdx ?? phaseTiers.findIndex((t) => t.id === lesson.tierId);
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
                pick(
                    `Unlock ${unlock.tierName} using ${unlock.missingGems} Mule Gems from your balance.`,
                    `Desbloquea ${translateTierName(unlock.tierId, lang)} usando ${unlock.missingGems} Gemas Mule de tu saldo.`,
                    `Desbloqueie ${translateTierName(unlock.tierId, lang)} usando ${unlock.missingGems} Mule Gems do seu saldo.`
                )
            );
            return;
        }
        const resolvedTierEntry = course.tiers[targetIdx >= 0 ? targetIdx : tierIdx];
        if (resolvedTierEntry) {
            const lessonIdx = resolvedTierEntry.lessons.findIndex((l) => l.id === lesson.id);
            const hasIncompletePrevious =
                lessonIdx > 0 &&
                resolvedTierEntry.lessons
                    .slice(0, lessonIdx)
                    .some((prev) => !completedIds.has(prev.id));
            if (hasIncompletePrevious && !completedIds.has(lesson.id)) {
                toast.info(
                    pick(
                        'Complete the previous task first to unlock this one.',
                        'Completa la tarea anterior primero para desbloquear esta.',
                        'Conclua a tarefa anterior primeiro para desbloquear esta.'
                    )
                );
                return;
            }
        }
        const effectiveMode = launchMode === 'boss' ? 'training' : launchMode;
        const modeQuery =
            effectiveMode && effectiveMode !== 'explain' ? `?mode=${effectiveMode}` : '';
        router.push(
            `${phaseBase}/${color}/${encodeURIComponent(course.topicName)}/lesson/${encodeURIComponent(lesson.id)}${modeQuery}`
        );
    };

    const handlePlayBossDrill = () => {
        const bossLesson =
            currentTierEntry.lessons.find((l) => l.kind === 'boss') ??
            nextPlayableLesson ??
            currentTierEntry.lessons[0];
        if (bossLesson) {
            handleLessonClick(bossLesson, 'training');
        }
    };

    const handleOpenSrsReview = (targetTierId?: string) => {
        const qs = new URLSearchParams({
            courseType: phase,
            color,
            topic: course.topicName,
        });
        if (targetTierId) {
            qs.set('tier', targetTierId);
        }
        router.push(`/openings/review?${qs.toString()}`);
    };

    const cardBg = darkMode ? '#1a2b34' : '#ffffff';
    const cardBorder = darkMode ? '#2b3f4b' : '#e5e9f0';
    const textPrimary = darkMode ? '#f8fafc' : '#0f172a';

    return (
        <DashboardContent maxWidth="lg" sx={{ pb: 8 }}>
            <Box sx={{ maxWidth: 1120, mx: 'auto', width: '100%' }}>
                {/* Top Course Header */}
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
                                onClick={() => router.push(`${phaseBase}?color=${color}`)}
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
                                {phaseLabel}
                            </Button>

                            <Box sx={{ minWidth: 0 }}>
                                <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap" useFlexGap>
                                    <Typography
                                        variant="h5"
                                        sx={{
                                            fontWeight: 800,
                                            color: textPrimary,
                                            letterSpacing: '-0.02em',
                                        }}
                                    >
                                        {localizedTopicName}
                                    </Typography>
                                    <Chip
                                        size="small"
                                        label={
                                            color === 'w'
                                                ? pick('As White', 'Con Blancas', 'De Brancas')
                                                : pick('As Black', 'Con Negras', 'De Pretas')
                                        }
                                        sx={{
                                            height: 22,
                                            fontSize: '0.7rem',
                                            fontWeight: 800,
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
                                                        : '#0f172a'
                                                    : '#ffffff',
                                        }}
                                    />
                                    <Chip
                                        size="small"
                                        label={localizedCourseTag}
                                        sx={{
                                            height: 22,
                                            fontSize: '0.7rem',
                                            fontWeight: 800,
                                            bgcolor: darkMode
                                                ? alpha('#38bdf8', 0.14)
                                                : alpha(BRAND_BLUE, 0.08),
                                            color: darkMode ? '#38bdf8' : BRAND_BLUE,
                                        }}
                                    />
                                </Stack>
                            </Box>
                        </Stack>
                    </Stack>
                </Paper>

                {/* MAIN 2-COLUMN COURSE LAYOUT */}
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                            xs: '1fr',
                            lg: 'minmax(0, 1fr) 280px',
                            xl: 'minmax(0, 1fr) 310px',
                        },
                        gap: { xs: 3, lg: 3 },
                        alignItems: 'start',
                    }}
                >
                    <Box sx={{ minWidth: 0 }}>
                        {!cmsLoaded ? (
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 6,
                                    borderRadius: 4,
                                    bgcolor: cardBg,
                                    border: `1px solid ${cardBorder}`,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 1.5,
                                }}
                            >
                                <CircularProgress size={28} />
                                <Typography
                                    variant="body2"
                                    sx={{ fontWeight: 700, color: darkMode ? '#94a3b8' : '#64748b' }}
                                >
                                    {pick(
                                        'Loading course tasks...',
                                        'Cargando tareas del curso...',
                                        'Carregando tarefas do curso...'
                                    )}
                                </Typography>
                            </Paper>
                        ) : (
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
                                        id={`phase-unit-${tierEntry.meta.id}`}
                                        sx={{ scrollMarginTop: 92 }}
                                    >
                                        <DuolingoCoursePath
                                            courseKey={courseKey}
                                            topicName={course.topicName}
                                            color={color}
                                            tier={tierEntry.meta}
                                            tierIdx={idx}
                                            lessons={tierEntry.lessons}
                                            completedIds={completedIds}
                                            bossDefeatedIds={emptyBossSet}
                                            claimedChests={claimedChests}
                                            currentUnlock={unlock}
                                            walletGems={walletGems}
                                            srsDueCount={srsDueCount}
                                            srsTotalCount={srsTotalCount}
                                            completedMemoryReviews={completedMemoryReviews}
                                            claimedLessonIds={claimedLessonIds}
                                            supportsBossBattle={false}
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
                                            onUnlockWithGems={() => handleUnlockTierWithGems(idx)}
                                            onBuyMoreGems={() => router.push('/gems')}
                                        />
                                    </Box>
                                );
                            })}
                        </Stack>
                        )}
                    </Box>

                    {/* RIGHT SIDEBAR: Duolingo Chess HUD + Sparring + Quests */}
                    <DuolingoCourseSidebar
                        topicName={course.topicName}
                        currentTier={currentTierEntry.meta}
                        nextTier={nextTierEntry?.meta ?? null}
                        tierIdx={tierIdx}
                        totalTiers={course.tiers.length}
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
                        earnedGemsInTier={earnedGemsInTier}
                        totalGemsInTier={totalGemsInTier}
                        bossDefeatedInTier={0}
                        totalCompletedInCourse={completedIds.size}
                        claimedChestsInCourse={claimedChestsInCourse}
                        claimedQuests={claimedQuests}
                        srsDueCount={srsDueCount}
                        supportsBossBattle={false}
                        nextPlayableLesson={nextPlayableLesson ?? null}
                        darkCanvas={darkMode}
                        onSelectTierIdx={handleJumpToTier}
                        onPlayMentorBoss={handlePlayBossDrill}
                        onOpenSrsReview={handleOpenSrsReview}
                        onOpenPuzzles={() => router.push('/puzzles')}
                        onOpenBookExplorer={() => router.push('/puzzles')}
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
                openingName={course.topicName}
                onUpgraded={() => setIsPro(true)}
            />
        </DashboardContent>
    );
}
