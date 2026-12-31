import type { RouteObject } from 'react-router';

import { Suspense } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import LinearProgress, { linearProgressClasses } from '@mui/material/LinearProgress';

import { DashboardLayout } from 'src/layouts/dashboard';
import { lazyWithRetry } from 'src/utils/chunk-reload';
import AuthGuard from './auth-guard';
import RoleGuard from './role-guard';

// ----------------------------------------------------------------------

export const LandingPage = lazyWithRetry(() => import('src/pages/landing'));
export const PrivacyPage = lazyWithRetry(() => import('src/pages/privacy'));
export const TermsPage = lazyWithRetry(() => import('src/pages/terms'));
export const DashboardPage = lazyWithRetry(() => import('src/pages/dashboard'));
export const OpeningsPage = lazyWithRetry(() => import('src/pages/openings'));
export const OpeningSrsReviewPage = lazyWithRetry(() => import('src/pages/opening-srs-review'));
export const OpeningCoursePage = lazyWithRetry(() => import('src/pages/opening-course'));
export const OpeningLessonPage = lazyWithRetry(() => import('src/pages/opening-lesson'));
export const MiddlegamePage = lazyWithRetry(() => import('src/pages/middlegame'));
export const EndgamePage = lazyWithRetry(() => import('src/pages/endgame'));
export const PhaseCoursePage = lazyWithRetry(() => import('src/pages/phase-course'));
export const PhaseLessonPage = lazyWithRetry(() => import('src/pages/phase-lesson'));
export const FoundationsPage = lazyWithRetry(() => import('src/pages/foundations'));
export const LearnModulePage = lazyWithRetry(() => import('src/pages/learn-module'));
export const FoundationLessonPage = lazyWithRetry(() => import('src/pages/foundation-lesson'));
export const PuzzlesPage = lazyWithRetry(() => import('src/pages/puzzles'));
export const GemsPage = lazyWithRetry(() => import('src/pages/gems'));
export const AccountProfilePage = lazyWithRetry(() => import('src/pages/account-profile'));
export const AccountSettingsPage = lazyWithRetry(() => import('src/pages/account-settings'));
export const UserPage = lazyWithRetry(() => import('src/pages/user'));
export const AdminOrdersPage = lazyWithRetry(() => import('src/pages/admin-orders'));
export const AdminUsersPage = lazyWithRetry(() => import('src/pages/admin-users'));
export const AdminOpeningsPage = lazyWithRetry(() => import('../pages/admin-openings'));
export const AdminOpeningDetailPage = lazyWithRetry(() => import('../pages/admin-opening-detail'));
export const AdminMiddlegamePage = lazyWithRetry(() => import('../pages/admin-middlegame'));
export const AdminMiddlegameDetailPage = lazyWithRetry(() => import('../pages/admin-middlegame-detail'));
export const AdminEndgamePage = lazyWithRetry(() => import('../pages/admin-endgame'));
export const AdminEndgameDetailPage = lazyWithRetry(() => import('../pages/admin-endgame-detail'));
export const AdminPuzzlesPage = lazyWithRetry(() => import('../pages/admin-puzzles'));
export const AdminMemberAchievementsPage = lazyWithRetry(() => import('src/pages/admin-member-achievements'));
export const AdminManagersPage = lazyWithRetry(() => import('src/pages/admin-managers'));
export const SignInPage = lazyWithRetry(() => import('src/pages/sign-in'));
export const ForgotPasswordPage = lazyWithRetry(() => import('src/pages/forgot-password'));
export const SignUpPage = lazyWithRetry(() => import('src/pages/sign-up'));
export const VerifyEmailPage = lazyWithRetry(() => import('src/pages/verify-email'));
export const Page404 = lazyWithRetry(() => import('src/pages/page-not-found'));

const renderFallback = () => (
    <Box
        sx={{
            display: 'flex',
            flex: '1 1 auto',
            alignItems: 'center',
            justifyContent: 'center',
        }}
    >
        <LinearProgress
            sx={{
                width: 1,
                maxWidth: 320,
                bgcolor: (theme) => varAlpha(theme.vars.palette.text.primaryChannel, 0.16),
                [`& .${linearProgressClasses.bar}`]: { bgcolor: 'text.primary' },
            }}
        />
    </Box>
);

export const routesSection: RouteObject[] = [
    {
        path: '/',
        element: (
            <Suspense fallback={renderFallback()}>
                <LandingPage />
            </Suspense>
        ),
    },
    {
        path: 'privacy',
        element: (
            <Suspense fallback={renderFallback()}>
                <PrivacyPage />
            </Suspense>
        ),
    },
    {
        path: 'terms',
        element: (
            <Suspense fallback={renderFallback()}>
                <TermsPage />
            </Suspense>
        ),
    },
    {
        element: (
            <AuthGuard>
                <DashboardLayout>
                    <Suspense fallback={renderFallback()}>
                        <Outlet />
                    </Suspense>
                </DashboardLayout>
            </AuthGuard>
        ),
        children: [
            {
                path: 'dashboard',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_USER']}>
                        <DashboardPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'openings',
                element: (
                    <RoleGuard allowedRoles={['ROLE_USER']}>
                        <OpeningsPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'openings/review',
                element: (
                    <RoleGuard allowedRoles={['ROLE_USER', 'ROLE_MANAGER', 'ROLE_ADMIN']}>
                        <OpeningSrsReviewPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'openings/:color/:openingName',
                element: (
                    <RoleGuard allowedRoles={['ROLE_USER']}>
                        <OpeningCoursePage />
                    </RoleGuard>
                ),
            },
            {
                path: 'openings/:color/:openingName/lesson/:lessonId',
                element: (
                    <RoleGuard allowedRoles={['ROLE_USER']}>
                        <OpeningLessonPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'middlegame',
                element: (
                    <RoleGuard allowedRoles={['ROLE_USER']}>
                        <MiddlegamePage />
                    </RoleGuard>
                ),
            },
            {
                path: 'middlegame/:color/:topicName',
                element: (
                    <RoleGuard allowedRoles={['ROLE_USER']}>
                        <PhaseCoursePage phase="middlegame" />
                    </RoleGuard>
                ),
            },
            {
                path: 'middlegame/:color/:topicName/lesson/:lessonId',
                element: (
                    <RoleGuard allowedRoles={['ROLE_USER']}>
                        <PhaseLessonPage phase="middlegame" />
                    </RoleGuard>
                ),
            },
            {
                path: 'endgame',
                element: (
                    <RoleGuard allowedRoles={['ROLE_USER']}>
                        <EndgamePage />
                    </RoleGuard>
                ),
            },
            {
                path: 'endgame/:color/:topicName',
                element: (
                    <RoleGuard allowedRoles={['ROLE_USER']}>
                        <PhaseCoursePage phase="endgame" />
                    </RoleGuard>
                ),
            },
            {
                path: 'endgame/:color/:topicName/lesson/:lessonId',
                element: (
                    <RoleGuard allowedRoles={['ROLE_USER']}>
                        <PhaseLessonPage phase="endgame" />
                    </RoleGuard>
                ),
            },
            {
                path: 'foundations',
                element: (
                    <RoleGuard allowedRoles={['ROLE_USER']}>
                        <FoundationsPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'foundations/learn/:moduleId',
                element: (
                    <RoleGuard allowedRoles={['ROLE_USER']}>
                        <LearnModulePage />
                    </RoleGuard>
                ),
            },
            {
                path: 'foundations/lessons/:lessonId',
                element: (
                    <RoleGuard allowedRoles={['ROLE_USER']}>
                        <FoundationLessonPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'puzzles',
                element: (
                    <RoleGuard allowedRoles={['ROLE_USER']}>
                        <PuzzlesPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'gems',
                element: (
                    <RoleGuard allowedRoles={['ROLE_USER']}>
                        <GemsPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'account/profile',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_USER']}>
                        <AccountProfilePage />
                    </RoleGuard>
                ),
            },
            {
                path: 'account/settings',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_USER']}>
                        <AccountSettingsPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'user',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER']}>
                        <UserPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'admin/orders',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER']}>
                        <AdminOrdersPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'admin/users',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER']}>
                        <AdminUsersPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'admin/pro-users',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER']}>
                        <Navigate to="/admin/users?plan=premium" replace />
                    </RoleGuard>
                ),
            },
            {
                path: 'admin/free-users',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER']}>
                        <Navigate to="/admin/users?plan=free" replace />
                    </RoleGuard>
                ),
            },
            {
                path: 'admin/openings',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER']}>
                        <AdminOpeningsPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'admin/openings/:slug',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER']}>
                        <AdminOpeningDetailPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'admin/middlegame',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER']}>
                        <AdminMiddlegamePage />
                    </RoleGuard>
                ),
            },
            {
                path: 'admin/middlegame/:slug',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER']}>
                        <AdminMiddlegameDetailPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'admin/endgame',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER']}>
                        <AdminEndgamePage />
                    </RoleGuard>
                ),
            },
            {
                path: 'admin/endgame/:slug',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER']}>
                        <AdminEndgameDetailPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'admin/puzzles',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER']}>
                        <AdminPuzzlesPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'admin/members/:userId/achievements',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER']}>
                        <AdminMemberAchievementsPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'admin/managers',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN']}>
                        <AdminManagersPage />
                    </RoleGuard>
                ),
            },
        ],
    },
    {
        path: 'sign-in',
        element: <SignInPage />,
    },
    {
        path: 'forgot-password',
        element: <ForgotPasswordPage />,
    },
    {
        path: 'sign-up',
        element: <SignUpPage />,
    },
    {
        path: 'verify-email',
        element: (
            <Suspense fallback={renderFallback()}>
                <VerifyEmailPage />
            </Suspense>
        ),
    },
    {
        path: '404',
        element: <Page404 />,
    },
    { path: '*', element: <Page404 /> },
];
