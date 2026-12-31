export const ENDPOINTS = {
    AUTH: {
        SIGN_IN: "/mule-chess/api/auth/signin",
        SIGN_UP: "/mule-chess/api/auth/signup",
        CHECK_EMAIL: "/mule-chess/api/auth/check-email",
        VERIFY_EMAIL: "/mule-chess/api/auth/verify-email",
        RESEND_VERIFICATION: "/mule-chess/api/auth/resend-verification",
        CHECK_VERIFICATION: "/mule-chess/api/auth/check-verification",
        FORGOT_PASSWORD: "/mule-chess/api/auth/forgot-password",
        FORGOT_PASSWORD_CONFIRM: "/mule-chess/api/auth/forgot-password/confirm",
        LOGIN_WITH_GOOGLE: "/mule-chess/api/auth/login-with-google",
        GOOGLE_CLIENT_ID: "/mule-chess/api/auth/google-client-id",
        LOGIN_WITH_APPLE: "/mule-chess/api/auth/login-with-apple",
        APPLE_CONFIG: "/mule-chess/api/auth/apple-config",
        REFRESH_TOKEN: "/mule-chess/api/auth/refresh-token",
        LOGOUT: "/mule-chess/api/auth/logout"
    },
    USER: {
        GET_ALL_USERS: "/mule-chess/api/user/all-users",
        GET_ALL_ROLES: "/mule-chess/api/user/all-roles",
        UPDATE_ACCESS: (id: number | string) => `/mule-chess/api/user/${id}/access`,
    },
    PROFILE: {
        CHANGE_PASSWORD: (userId: number | string) => `/mule-chess/api/profile/change-password/${userId}`,
        UPDATE_PERSONAL_INFO: (userId: number | string) => `/mule-chess/api/profile/edit-personal-info/${userId}`,
    },
    TRANSLATE: {
        BATCH: "/mule-chess/api/translate/batch",
    },
    FOUNDATIONS: {
        ROADMAP: "/mule-chess/api/foundations/roadmap",
        LESSON_DETAIL: (lessonId: number | string) => `/mule-chess/api/foundations/lessons/${lessonId}`,
        COMPLETE_LESSON: (lessonId: number | string) => `/mule-chess/api/foundations/lessons/${lessonId}/complete`,
        SKIP_CHAPTER: (chapterId: number | string) => `/mule-chess/api/foundations/chapters/${chapterId}/skip`,
    },
    SUBSCRIPTION: {
        STATUS: "/mule-chess/api/subscription/status",
        UPGRADE: "/mule-chess/api/subscription/upgrade",
        CANCEL: "/mule-chess/api/subscription/cancel",
        RESUME: "/mule-chess/api/subscription/resume",
        PURCHASE_GEMS: "/mule-chess/api/subscription/gems/purchase",
        CHECKOUT_PRO: "/mule-chess/api/subscription/checkout/pro",
        CHECKOUT_GEMS: "/mule-chess/api/subscription/checkout/gems",
        CHECKOUT_VERIFY: "/mule-chess/api/subscription/checkout/verify",
        BILLING_PORTAL: "/mule-chess/api/subscription/portal",
    },
    COURSE_PROGRESS: {
        ROOT: "/mule-chess/api/course-progress",
        SYNC: "/mule-chess/api/course-progress/sync",
        LEARN: "/mule-chess/api/course-progress/learn",
        PUZZLES: "/mule-chess/api/course-progress/puzzles",
        PUZZLES_LEADERBOARD: "/mule-chess/api/course-progress/puzzles/leaderboard",
        GEMS: "/mule-chess/api/course-progress/gems",
    },
    SRS: {
        SUMMARY: "/mule-chess/api/srs/summary",
        DUE: "/mule-chess/api/srs/due",
        ENROLL: "/mule-chess/api/srs/enroll",
        REVIEW: "/mule-chess/api/srs/review",
        DELETE: (cardId: number | string) => `/mule-chess/api/srs/${cardId}`,
    },
    ADMIN: {
        ORDERS: "/mule-chess/api/admin/orders",
        MEMBERS: "/mule-chess/api/admin/members",
        MEMBER_STATUS: (userId: number | string) => `/mule-chess/api/admin/members/${userId}/status`,
        MEMBER_ACHIEVEMENTS: (userId: number | string) => `/mule-chess/api/admin/members/${userId}/achievements`,
        MANAGERS: "/mule-chess/api/admin/managers",
        MANAGER_STATUS: (userId: number | string) => `/mule-chess/api/admin/managers/${userId}/status`,
    },
    OPENING_CMS: {
        PLAYER_CATALOG: "/mule-chess/api/openings-cms/catalog",
        PLAYER_PLAN: "/mule-chess/api/openings-cms/player-plan",
        DISCOVER: "/mule-chess/api/openings-cms/discover",
        ADMIN_OPENINGS: "/mule-chess/api/openings-cms/admin/openings",
        ADMIN_OPENING_DETAIL: (slug: string) =>
            `/mule-chess/api/openings-cms/admin/openings/${encodeURIComponent(slug)}`,
        ADMIN_SAVE_UNIT: (slug: string, unitIndex: number) =>
            `/mule-chess/api/openings-cms/admin/openings/${encodeURIComponent(slug)}/units/${unitIndex}`,
        ADMIN_RESET_UNIT: (slug: string, unitIndex: number) =>
            `/mule-chess/api/openings-cms/admin/openings/${encodeURIComponent(slug)}/units/${unitIndex}/reset`,
        ADMIN_EXPORT: "/mule-chess/api/openings-cms/admin/export",
        ADMIN_IMPORT: "/mule-chess/api/openings-cms/admin/import",
    },
    PUZZLE_CMS: {
        PLAYER_CONFIG: "/mule-chess/api/puzzles-cms/player-config",
        ADMIN_TIERS: "/mule-chess/api/puzzles-cms/admin/tiers",
        ADMIN_SAVE_TIER: (tierIndex: number) =>
            `/mule-chess/api/puzzles-cms/admin/tiers/${tierIndex}`,
        ADMIN_RESET_TIER: (tierIndex: number) =>
            `/mule-chess/api/puzzles-cms/admin/tiers/${tierIndex}/reset`,
    },
    PLAYER_CHESS_DATA: {
        BASE: "/mule-chess/api/player-chess-data",
        REFRESH: "/mule-chess/api/player-chess-data/refresh",
    },
};
