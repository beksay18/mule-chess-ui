import Box from '@mui/material/Box';

import { CONFIG } from 'src/config-global';
import { AuthHeader } from 'src/sections/auth/auth-header';
import { SignInView } from 'src/sections/auth/view';

export default function Page() {
  return (
    <>
      <title>{`Sign in - ${CONFIG.appName}`}</title>
      <Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', bgcolor: '#f6f8fb' }}>
        <AuthHeader />
        <SignInView />
      </Box>
    </>
  );
}
