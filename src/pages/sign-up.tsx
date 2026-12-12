import Box from '@mui/material/Box';

import { CONFIG } from 'src/config-global';
import { AuthHeader } from 'src/sections/auth/auth-header';
import { SignUpView } from 'src/sections/auth/signUp/view';

export default function Page() {
  return (
    <>
      <title>{`Sign up - ${CONFIG.appName}`}</title>
      <Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', bgcolor: '#f6f8fb' }}>
        <AuthHeader />
        <SignUpView />
      </Box>
    </>
  );
}
