import type { RouteObject } from 'react-router';

import { lazy, Suspense } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import LinearProgress, { linearProgressClasses } from '@mui/material/LinearProgress';

import { DashboardLayout } from 'src/layouts/dashboard';
import AuthGuard from './auth-guard';
import RoleGuard from './role-guard';

// ----------------------------------------------------------------------

export const DashboardPage = lazy(() => import('src/pages/dashboard'));
export const OpeningsPage = lazy(() => import('src/pages/openings'));
export const OpeningCoursePage = lazy(() => import('src/pages/opening-course'));
export const FoundationsPage = lazy(() => import('src/pages/foundations'));
export const FoundationLessonPage = lazy(() => import('src/pages/foundation-lesson'));
export const AccountProfilePage = lazy(() => import('src/pages/account-profile'));
export const AccountSettingsPage = lazy(() => import('src/pages/account-settings'));
export const UserPage = lazy(() => import('src/pages/user'));
export const SignInPage = lazy(() => import('src/pages/sign-in'));
export const ForgotPasswordPage = lazy(() => import('src/pages/forgot-password'));
export const SignUpPage = lazy(() => import('src/pages/sign-up'));
export const Page404 = lazy(() => import('src/pages/page-not-found'));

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
                index: true,
                element: <Navigate to="/dashboard" replace />,
            },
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
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_USER']}>
                        <OpeningsPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'openings/:color/:openingName',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_USER']}>
                        <OpeningCoursePage />
                    </RoleGuard>
                ),
            },
            {
                path: 'foundations',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_USER']}>
                        <FoundationsPage />
                    </RoleGuard>
                ),
            },
            {
                path: 'foundations/lessons/:lessonId',
                element: (
                    <RoleGuard allowedRoles={['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_USER']}>
                        <FoundationLessonPage />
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
        path: '404',
        element: <Page404 />,
    },
    { path: '*', element: <Page404 /> },
];
