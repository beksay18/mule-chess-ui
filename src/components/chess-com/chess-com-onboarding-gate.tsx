import { useState, useEffect, type FormEvent } from 'react';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import SportsEsportsRoundedIcon from '@mui/icons-material/SportsEsportsRounded';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';

import {
    getCurrentUser,
    updateCurrentUserPerson,
    getEffectiveLichessUsername,
    getEffectiveChessComUsername,
} from 'src/api';
import {
    clearChessComCache,
    type ChessComStats,
    type ChessComProfile,
    verifyChessComAccount,
} from 'src/api/chess-com';
import {
    clearLichessCache,
    verifyLichessAccount,
} from 'src/api/lichess';
import { updatePersonalInfo } from 'src/api/profile';
import { useAppLanguage } from 'src/utils/i18n';

const BRAND_BLUE = '#175195';
const SUCCESS_GREEN = '#059669';

type PlatformKind = 'chess.com' | 'lichess';

export function ChessComOnboardingGate() {
    const { pick } = useAppLanguage();
    const [linkedUsername, setLinkedUsername] = useState<string>(
        () => getEffectiveChessComUsername() || getEffectiveLichessUsername()
    );
    const [platform, setPlatform] = useState<PlatformKind>('chess.com');
    const [input, setInput] = useState('');
    const [verifying, setVerifying] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [verified, setVerified] = useState<{
        platform: PlatformKind;
        profile: Pick<ChessComProfile, 'username' | 'name' | 'avatar'>;
        stats: ChessComStats;
    } | null>(null);

    useEffect(() => {
        const sync = () =>
            setLinkedUsername(getEffectiveChessComUsername() || getEffectiveLichessUsername());
        window.addEventListener('current-user-updated', sync);
        return () => window.removeEventListener('current-user-updated', sync);
    }, []);

    const currentUser = getCurrentUser();
    const normalizedRole = (currentUser?.role || '').toUpperCase();
    const isStaff = normalizedRole === 'ROLE_ADMIN' || normalizedRole === 'ROLE_MANAGER';
    const open = Boolean(currentUser) && !isStaff && !linkedUsername;

    const handleVerifyAndContinue = async (e?: FormEvent) => {
        e?.preventDefault();
        const trimmed = input.trim();
        const siteLabel = platform === 'lichess' ? 'Lichess.org' : 'Chess.com';
        if (!trimmed) {
            setError(
                pick(
                    `Please enter your ${siteLabel} username to continue.`,
                    `Ingresa tu usuario de ${siteLabel} para continuar.`,
                    `Informe seu nome de usuário do ${siteLabel} para continuar.`
                )
            );
            return;
        }
        const pattern = platform === 'lichess' ? /^[a-zA-Z0-9_-]{2,30}$/ : /^[a-zA-Z0-9_-]{3,40}$/;
        if (!pattern.test(trimmed)) {
            setError(
                pick(
                    `Enter a valid ${siteLabel} username (letters, numbers, underscores, or hyphens).`,
                    `Ingresa un usuario válido de ${siteLabel} (letras, números, guiones bajos o guiones).`,
                    `Informe um nome de usuário válido do ${siteLabel} (letras, números, sublinhados ou hifens).`
                )
            );
            return;
        }

        setError('');
        setVerifying(true);
        try {
            if (platform === 'lichess') {
                const result = await verifyLichessAccount(trimmed);
                setVerified({
                    platform: 'lichess',
                    profile: {
                        username: result.profile.username,
                        name: result.profile.profile?.realName,
                    },
                    stats: result.stats,
                });
            } else {
                const result = await verifyChessComAccount(trimmed);
                setVerified({
                    platform: 'chess.com',
                    profile: result.profile,
                    stats: result.stats,
                });
            }
        } catch (err: unknown) {
            setVerified(null);
            if (
                err instanceof Error &&
                (err.message === 'CHESS_COM_NOT_FOUND' || err.message === 'LICHESS_NOT_FOUND')
            ) {
                setError(
                    pick(
                        `No ${siteLabel} player found with username "${trimmed}". Check the spelling and try again.`,
                        `No se encontró ningún jugador de ${siteLabel} con el usuario "${trimmed}". Verifica la ortografía e inténtalo de nuevo.`,
                        `Nenhum jogador do ${siteLabel} encontrado com o usuário "${trimmed}". Verifique a grafia e tente novamente.`
                    )
                );
            } else {
                setError(
                    pick(
                        `Could not reach ${siteLabel} to verify that username. Please try again.`,
                        `No se pudo conectar con ${siteLabel} para verificar ese usuario. Inténtalo de nuevo.`,
                        `Não foi possível conectar ao ${siteLabel} para verificar esse usuário. Tente novamente.`
                    )
                );
            }
        } finally {
            setVerifying(false);
        }
    };

    const handleConfirmSave = async () => {
        if (!currentUser || !verified) return;
        const canonicalUsername = verified.profile.username || input.trim();
        setSaving(true);
        setError('');
        try {
            const payload =
                verified.platform === 'lichess'
                    ? { lichessUsername: canonicalUsername }
                    : { chessComUsername: canonicalUsername };

            await updatePersonalInfo(currentUser.userId, {
                firstName: currentUser.person?.firstName || '',
                lastName: currentUser.person?.lastName || '',
                phoneNumber: currentUser.person?.phoneNumber || '',
                ...payload,
            }).catch(() => null);

            if (verified.platform === 'lichess') {
                clearLichessCache();
                updateCurrentUserPerson({ lichessUsername: canonicalUsername });
            } else {
                clearChessComCache();
                updateCurrentUserPerson({ chessComUsername: canonicalUsername });
            }
            setLinkedUsername(canonicalUsername);
        } catch {
            setError(
                pick(
                    'Could not save your chess account. Please try again.',
                    'No se pudo guardar tu cuenta de ajedrez. Inténtalo de nuevo.',
                    'Não foi possível salvar sua conta de xadrez. Tente novamente.'
                )
            );
        } finally {
            setSaving(false);
        }
    };

    if (!open) return null;

    return (
        <Dialog
            open={open}
            maxWidth="sm"
            fullWidth
            disableEscapeKeyDown
            PaperProps={{
                sx: {
                    borderRadius: 4,
                    overflow: 'hidden',
                    border: '1px solid var(--palette-divider)',
                    boxShadow: '0 24px 64px -16px rgba(15, 23, 42, 0.24)',
                },
            }}
        >
            {/* Top Banner */}
            <Box
                sx={{
                    px: { xs: 3, sm: 4 },
                    py: 3,
                    background: `linear-gradient(135deg, ${BRAND_BLUE} 0%, #103b6d 100%)`,
                    color: '#ffffff',
                }}
            >
                <Stack direction="row" alignItems="center" spacing={1.5} mb={1}>
                    <Box
                        sx={{
                            width: 40,
                            height: 40,
                            borderRadius: 2.5,
                            bgcolor: alpha('#ffffff', 0.16),
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <SportsEsportsRoundedIcon sx={{ fontSize: 22 }} />
                    </Box>
                    <Chip
                        label={pick('Required Step', 'Paso requerido', 'Etapa obrigatória')}
                        size="small"
                        sx={{
                            fontWeight: 800,
                            fontSize: '0.7rem',
                            letterSpacing: '0.05em',
                            textTransform: 'uppercase',
                            bgcolor: alpha('#ffffff', 0.18),
                            color: '#ffffff',
                        }}
                    />
                </Stack>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#ffffff' }}>
                    {pick(
                        'Connect your Chess.com or Lichess account',
                        'Conecta tu cuenta de Chess.com o Lichess',
                        'Conecte sua conta do Chess.com ou Lichess'
                    )}
                </Typography>
                <Typography variant="body2" sx={{ color: alpha('#ffffff', 0.85), mt: 0.5 }}>
                    {pick(
                        "We'll import your recent games, analyze your weaker sides, and map your White & Black opening win rates automatically.",
                        'Importaremos tus partidas recientes, analizaremos tus puntos débiles y calcularemos tus tasas de victoria con Blancas y Negras automáticamente.',
                        'Vamos importar suas partidas recentes, analisar seus pontos fracos e calcular automaticamente suas taxas de vitória de Brancas e Pretas.'
                    )}
                </Typography>
            </Box>

            <DialogContent sx={{ p: { xs: 3, sm: 4 } }}>
                <Stack component="form" onSubmit={handleVerifyAndContinue} spacing={2.5}>
                    <Stack
                        direction="row"
                        spacing={0.75}
                        sx={{
                            p: 0.5,
                            borderRadius: 2.25,
                            bgcolor: 'background.neutral',
                            border: '1px solid var(--palette-divider)',
                        }}
                    >
                        {(
                            [
                                { id: 'chess.com' as const, label: 'Chess.com' },
                                { id: 'lichess' as const, label: 'Lichess.org' },
                            ]
                        ).map((opt) => {
                            const active = platform === opt.id;
                            return (
                                <Button
                                    key={opt.id}
                                    fullWidth
                                    size="small"
                                    onClick={() => {
                                        setPlatform(opt.id);
                                        setVerified(null);
                                        setError('');
                                    }}
                                    sx={{
                                        borderRadius: 1.75,
                                        textTransform: 'none',
                                        fontWeight: 800,
                                        bgcolor: active ? 'background.paper' : 'transparent',
                                        color: active ? 'text.primary' : 'text.secondary',
                                        boxShadow: active
                                            ? '0 2px 6px rgba(15, 23, 42, 0.08)'
                                            : 'none',
                                        '&:hover': {
                                            bgcolor: active ? 'background.paper' : alpha('#0f172a', 0.04),
                                        },
                                    }}
                                >
                                    {opt.label}
                                </Button>
                            );
                        })}
                    </Stack>

                    {error && (
                        <Alert severity="error" sx={{ borderRadius: 2 }}>
                            {error}
                        </Alert>
                    )}

                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
                        <TextField
                            fullWidth
                            autoFocus
                            label={
                                platform === 'lichess'
                                    ? pick(
                                          'Lichess.org username',
                                          'Usuario de Lichess.org',
                                          'Usuário do Lichess.org'
                                      )
                                    : pick(
                                          'Chess.com username',
                                          'Usuario de Chess.com',
                                          'Usuário do Chess.com'
                                      )
                            }
                            placeholder={
                                platform === 'lichess'
                                    ? pick(
                                          'e.g. DrNykterstein',
                                          'ej. DrNykterstein',
                                          'ex.: DrNykterstein'
                                      )
                                    : pick(
                                          'e.g. hikaru or magnuscarlsen',
                                          'ej. hikaru o magnuscarlsen',
                                          'ex.: hikaru ou magnuscarlsen'
                                      )
                            }
                            value={input}
                            onChange={(e) => {
                                setInput(e.target.value);
                                setVerified(null);
                                setError('');
                            }}
                            sx={{
                                '& .MuiOutlinedInput-root': { borderRadius: 2.25 },
                            }}
                        />
                        <Button
                            type="submit"
                            variant={verified ? 'outlined' : 'contained'}
                            disabled={verifying || !input.trim()}
                            sx={{
                                px: 3,
                                minWidth: 120,
                                borderRadius: 2.25,
                                textTransform: 'none',
                                fontWeight: 700,
                                flexShrink: 0,
                                ...(!verified && {
                                    bgcolor: BRAND_BLUE,
                                    '&:hover': { bgcolor: '#124578' },
                                }),
                            }}
                        >
                            {verifying ? (
                                <CircularProgress size={18} color="inherit" />
                            ) : (
                                pick('Verify', 'Verificar', 'Verificar')
                            )}
                        </Button>
                    </Stack>

                    {verified && (
                        <Box
                            sx={{
                                p: 2.25,
                                borderRadius: 3,
                                bgcolor: 'background.neutral',
                                border: '1px solid #a7f3d0',
                            }}
                        >
                            <Stack direction="row" alignItems="center" spacing={1.75} mb={2}>
                                <Avatar
                                    src={verified.profile.avatar}
                                    sx={{
                                        width: 48,
                                        height: 48,
                                        bgcolor: BRAND_BLUE,
                                        fontWeight: 800,
                                    }}
                                >
                                    {verified.profile.username.slice(0, 2).toUpperCase()}
                                </Avatar>
                                <Box sx={{ minWidth: 0, flex: 1 }}>
                                    <Stack direction="row" alignItems="center" spacing={0.75}>
                                        <Typography
                                            variant="subtitle1"
                                            sx={{ fontWeight: 800, color: 'text.primary' }}
                                        >
                                            {verified.profile.username}
                                        </Typography>
                                        <CheckCircleRoundedIcon
                                            sx={{ fontSize: 18, color: SUCCESS_GREEN }}
                                        />
                                    </Stack>
                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                        {verified.profile.name ||
                                            (verified.platform === 'lichess'
                                                ? pick(
                                                      'Verified Lichess.org player',
                                                      'Jugador verificado de Lichess.org',
                                                      'Jogador verificado do Lichess.org'
                                                  )
                                                : pick(
                                                      'Verified Chess.com player',
                                                      'Jugador verificado de Chess.com',
                                                      'Jogador verificado do Chess.com'
                                                  ))}
                                    </Typography>
                                </Box>
                            </Stack>

                            <Stack direction="row" spacing={1.25}>
                                {[
                                    {
                                        label: 'Blitz',
                                        val: verified.stats.chess_blitz?.last?.rating,
                                        icon: <BoltRoundedIcon sx={{ fontSize: 14, color: '#d97706' }} />,
                                    },
                                    {
                                        label: pick('Rapid', 'Rápida', 'Rápidas'),
                                        val: verified.stats.chess_rapid?.last?.rating,
                                        icon: <TimerOutlinedIcon sx={{ fontSize: 14, color: SUCCESS_GREEN }} />,
                                    },
                                    {
                                        label: 'Bullet',
                                        val: verified.stats.chess_bullet?.last?.rating,
                                        icon: <BoltRoundedIcon sx={{ fontSize: 14, color: '#ea580c' }} />,
                                    },
                                ].map((item) => (
                                    <Box
                                        key={item.label}
                                        sx={{
                                            flex: 1,
                                            p: 1.25,
                                            borderRadius: 2,
                                            bgcolor: 'background.paper',
                                            border: '1px solid var(--palette-divider)',
                                        }}
                                    >
                                        <Stack direction="row" alignItems="center" spacing={0.5}>
                                            {item.icon}
                                            <Typography
                                                variant="caption"
                                                sx={{ fontWeight: 700, color: 'text.secondary' }}
                                            >
                                                {item.label}
                                            </Typography>
                                        </Stack>
                                        <Typography
                                            variant="subtitle1"
                                            sx={{ fontWeight: 800, color: 'text.primary', mt: 0.25 }}
                                        >
                                            {item.val ?? '—'}
                                        </Typography>
                                    </Box>
                                ))}
                            </Stack>
                        </Box>
                    )}

                    <Button
                        fullWidth
                        size="large"
                        variant="contained"
                        disabled={!verified || saving}
                        endIcon={<ArrowForwardRoundedIcon />}
                        onClick={handleConfirmSave}
                        sx={{
                            py: 1.3,
                            borderRadius: 2.5,
                            textTransform: 'none',
                            fontWeight: 800,
                            bgcolor: SUCCESS_GREEN,
                            boxShadow: verified
                                ? `0 8px 20px ${alpha(SUCCESS_GREEN, 0.28)}`
                                : 'none',
                            '&:hover': { bgcolor: '#047857' },
                        }}
                    >
                        {saving
                            ? pick('Connecting account…', 'Conectando cuenta…', 'Conectando conta…')
                            : pick('Continue to Dashboard', 'Continuar al Panel', 'Continuar para o Painel')}
                    </Button>
                </Stack>
            </DialogContent>
        </Dialog>
    );
}
