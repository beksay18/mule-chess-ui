import { useState } from 'react';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';

import { getCurrentUser } from 'src/api';
import { changePassword } from 'src/api/profile';
import { LanguageSwitcher } from 'src/components/language/language-switcher';
import { DashboardContent } from 'src/layouts/dashboard';
import { isStaffRole, useAppLanguage } from 'src/utils/i18n';

const BRAND_BLUE = '#175195';

export function AccountSettingsView() {
    const { pick } = useAppLanguage();
    const isStaff = isStaffRole(getCurrentUser()?.role);
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPasswords, setShowPasswords] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleSave = async () => {
        const userId = getCurrentUser()?.userId;
        if (!userId) {
            setError(
                pick(
                    'Sign in again to change your password.',
                    'Inicia sesión de nuevo para cambiar tu contraseña.',
                    'Entre novamente para alterar sua senha.'
                )
            );
            return;
        }
        if (!currentPassword || !newPassword || !confirmPassword) {
            setError(
                pick(
                    'Fill in the current password and the new password.',
                    'Completa la contraseña actual y la nueva contraseña.',
                    'Preencha a senha atual e a nova senha.'
                )
            );
            return;
        }
        if (newPassword.length < 8) {
            setError(
                pick(
                    'The new password must be at least 8 characters.',
                    'La nueva contraseña debe tener al menos 8 caracteres.',
                    'A nova senha deve ter pelo menos 8 caracteres.'
                )
            );
            return;
        }
        if (newPassword !== confirmPassword) {
            setError(
                pick(
                    'The new passwords do not match.',
                    'Las nuevas contraseñas no coinciden.',
                    'As novas senhas não coincidem.'
                )
            );
            return;
        }
        if (newPassword === currentPassword) {
            setError(
                pick(
                    'Choose a password that is different from the current one.',
                    'Elige una contraseña diferente a la actual.',
                    'Escolha uma senha diferente da atual.'
                )
            );
            return;
        }

        setSaving(true);
        setError('');
        setSuccess('');
        try {
            const result = await changePassword(userId, {
                oldPassword: currentPassword,
                newPassword,
            });
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setSuccess(
                result.message ||
                    pick('Password updated.', 'Contraseña actualizada.', 'Senha atualizada.')
            );
        } catch (err: unknown) {
            const response = (err as { response?: { data?: { message?: string } } })?.response;
            setError(
                response?.data?.message ||
                    pick(
                        'The password could not be changed. Check the current password and try again.',
                        'No se pudo cambiar la contraseña. Revisa tu contraseña actual e inténtalo de nuevo.',
                        'Não foi possível alterar a senha. Verifique a senha atual e tente novamente.'
                    )
            );
        } finally {
            setSaving(false);
        }
    };

    const visibility = (
        <InputAdornment position="end">
            <IconButton
                onClick={() => setShowPasswords((visible) => !visible)}
                edge="end"
                aria-label={
                    showPasswords
                        ? pick('Hide passwords', 'Ocultar contraseñas', 'Ocultar senhas')
                        : pick('Show passwords', 'Mostrar contraseñas', 'Mostrar senhas')
                }
            >
                {showPasswords ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
            </IconButton>
        </InputAdornment>
    );

    return (
        <DashboardContent maxWidth="md">
            <Stack spacing={3} sx={{ mb: 4 }}>
                {!isStaff && <LanguageSwitcher variant="card" />}

                <Typography sx={{ color: 'text.secondary' }}>
                    {pick(
                        'Change the password you use to sign in.',
                        'Cambia la contraseña que usas para iniciar sesión.',
                        'Altere a senha usada para entrar na sua conta.'
                    )}
                </Typography>
                <Paper
                    elevation={0}
                    sx={{ p: 3, borderRadius: 2.5, border: '1px solid', borderColor: 'divider' }}
                >
                    <Stack spacing={2.5}>
                        {error && <Alert severity="error">{error}</Alert>}
                        {success && <Alert severity="success">{success}</Alert>}
                        <TextField
                            label={pick('Current password', 'Contraseña actual', 'Senha atual')}
                            type={showPasswords ? 'text' : 'password'}
                            value={currentPassword}
                            onChange={(event) => setCurrentPassword(event.target.value)}
                            fullWidth
                            autoComplete="current-password"
                            slotProps={{ input: { endAdornment: visibility } }}
                        />
                        <TextField
                            label={pick('New password', 'Nueva contraseña', 'Nova senha')}
                            type={showPasswords ? 'text' : 'password'}
                            value={newPassword}
                            onChange={(event) => setNewPassword(event.target.value)}
                            fullWidth
                            autoComplete="new-password"
                            helperText={pick(
                                'At least 8 characters',
                                'Al menos 8 caracteres',
                                'Pelo menos 8 caracteres'
                            )}
                        />
                        <TextField
                            label={pick(
                                'Confirm new password',
                                'Confirmar nueva contraseña',
                                'Confirmar nova senha'
                            )}
                            type={showPasswords ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(event) => setConfirmPassword(event.target.value)}
                            fullWidth
                            autoComplete="new-password"
                        />
                        <Box>
                            <Button
                                variant="contained"
                                onClick={handleSave}
                                disabled={saving}
                                sx={{
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    bgcolor: BRAND_BLUE,
                                    '&:hover': { bgcolor: '#124578' },
                                }}
                            >
                                {saving
                                    ? pick('Saving…', 'Guardando…', 'Salvando…')
                                    : pick('Update password', 'Actualizar contraseña', 'Atualizar senha')}
                            </Button>
                        </Box>
                    </Stack>
                </Paper>
            </Stack>
        </DashboardContent>
    );
}
