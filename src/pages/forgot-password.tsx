import Box from '@mui/material/Box';

import { CONFIG } from 'src/config-global';
import { AuthHeader } from 'src/sections/auth/auth-header';
import { ForgotPasswordView } from 'src/sections/auth/forgot-password-view';

export default function Page() {
    return (
        <>
            <title>{`Forgot password - ${CONFIG.appName}`}</title>
            <Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', bgcolor: '#f6f8fb' }}>
                <AuthHeader />
                <ForgotPasswordView />
            </Box>
        </>
    );
}
