import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { Logo } from 'src/components/logo';
import { useAppLanguage } from 'src/utils/i18n';
import { RouterLink } from 'src/routes/components';

// ----------------------------------------------------------------------

export function NotFoundView() {
  const { pick } = useAppLanguage();

  return (
    <>
      <Logo sx={{ position: 'fixed', top: 20, left: 20 }} />

      <Container
        sx={{
          py: 10,
          flexGrow: 1,
          display: 'flex',
          alignItems: 'center',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        <Typography variant="h3" sx={{ mb: 2 }}>
          {pick(
            'Sorry, page not found!',
            '¡Lo sentimos, página no encontrada!',
            'Desculpe, página não encontrada!'
          )}
        </Typography>

        <Typography sx={{ color: 'text.secondary', maxWidth: 480, textAlign: 'center' }}>
          {pick(
            'Sorry, we couldn’t find the page you’re looking for. Perhaps you’ve mistyped the URL? Be sure to check your spelling.',
            'No pudimos encontrar la página que buscas. Quizás escribiste mal la URL. Verifica la dirección e inténtalo de nuevo.',
            'Não conseguimos encontrar a página que você procura. Talvez tenha digitado o endereço incorretamente? Verifique a URL e tente novamente.'
          )}
        </Typography>

        <Box
          component="img"
          src="/assets/illustrations/illustration-404.svg"
          sx={{
            width: 320,
            height: 'auto',
            my: { xs: 5, sm: 10 },
          }}
        />

        <Button component={RouterLink} href="/" size="large" variant="contained" color="inherit">
          {pick('Go to home', 'Ir al inicio', 'Voltar ao início')}
        </Button>
      </Container>
    </>
  );
}
