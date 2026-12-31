import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import { alpha } from '@mui/material/styles';

import { Logo } from 'src/components/logo';
import { LanguageSwitcher } from 'src/components/language/language-switcher';

const BRAND_BLUE = '#175195';

export function AuthHeader() {
    return (
        <Box
            component="header"
            sx={{
                py: 2,
                bgcolor: '#ffffff',
                borderBottom: `1px solid ${alpha(BRAND_BLUE, 0.1)}`,
            }}
        >
            <Container
                maxWidth="lg"
                sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
            >
                <Box sx={{ width: 72 }} />
                <Logo />
                <LanguageSwitcher variant="compact" />
            </Container>
        </Box>
    );
}
