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
import { isStaffRole } from 'src/utils/i18n';
import { useTranslation } from 'src/assets/languages/useTranslation';

const BRAND_BLUE = '#175195';

export function AccountSettingsView() {
    const { t } = useTranslation();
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
                t('settings.signInAgainToChange')
            );
            return;
        }
        if (!currentPassword || !newPassword || !confirmPassword) {
            setError(
                t('settings.fillInTheCurrentPassword')
            );
            return;
        }
        if (newPassword.length < 8) {
            setError(
                t('settings.theNewPasswordMustBe')
            );
            return;
        }
        if (newPassword !== confirmPassword) {
            setError(
                t('settings.theNewPasswordsDoNot')
            );
            return;
        }
        if (newPassword === currentPassword) {
            setError(
                t('settings.chooseAPasswordThatIs')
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
                    t('settings.passwordUpdated')
            );
        } catch (err: unknown) {
            const response = (err as { response?: { data?: { message?: string } } })?.response;
            setError(
                response?.data?.message ||
                    t('settings.thePasswordCouldNotBe')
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
                        ? t('settings.hidePasswords')
                        : t('settings.showPasswords')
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
                    {t('settings.changeThePasswordYouUse')}
                </Typography>
                <Paper
                    elevation={0}
                    sx={{ p: 3, borderRadius: 2.5, border: '1px solid', borderColor: 'divider' }}
                >
                    <Stack spacing={2.5}>
                        {error && <Alert severity="error">{error}</Alert>}
                        {success && <Alert severity="success">{success}</Alert>}
                        <TextField
                            label={t('settings.currentPassword')}
                            type={showPasswords ? 'text' : 'password'}
                            value={currentPassword}
                            onChange={(event) => setCurrentPassword(event.target.value)}
                            fullWidth
                            autoComplete="current-password"
                            slotProps={{ input: { endAdornment: visibility } }}
                        />
                        <TextField
                            label={t('settings.newPassword')}
                            type={showPasswords ? 'text' : 'password'}
                            value={newPassword}
                            onChange={(event) => setNewPassword(event.target.value)}
                            fullWidth
                            autoComplete="new-password"
                            helperText={t('settings.atLeast8Characters')}
                        />
                        <TextField
                            label={t('settings.confirmNewPassword')}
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
                                    ? t('settings.saving')
                                    : t('settings.updatePassword')}
                            </Button>
                        </Box>
                    </Stack>
                </Paper>
            </Stack>
        </DashboardContent>
    );
}
