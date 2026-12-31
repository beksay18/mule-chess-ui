import { useState, useEffect } from 'react';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import VolumeOffRoundedIcon from '@mui/icons-material/VolumeOffRounded';
import VolumeUpRoundedIcon from '@mui/icons-material/VolumeUpRounded';

import {
    playChessSound,
    isChessSoundEnabled,
    setChessSoundEnabled,
    subscribeChessSoundPreference,
} from 'src/utils/chess-sounds';
import { useAppLanguage } from 'src/utils/i18n';

export function ChessSoundToggle() {
    const { pick } = useAppLanguage();
    const [enabled, setEnabled] = useState<boolean>(() => isChessSoundEnabled());

    useEffect(() => subscribeChessSoundPreference(setEnabled), []);

    const handleToggle = () => {
        const next = !enabled;
        setChessSoundEnabled(next);
        setEnabled(next);
        if (next) {
            playChessSound('move');
        }
    };

    const label = enabled
        ? pick(
              'Mute board sounds',
              'Silenciar sonidos del tablero',
              'Silenciar sons do tabuleiro'
          )
        : pick(
              'Enable board sounds',
              'Activar sonidos del tablero',
              'Ativar sons do tabuleiro'
          );

    return (
        <Tooltip title={label} arrow>
            <IconButton
                size="small"
                onClick={handleToggle}
                aria-label={label}
                sx={{
                    width: 32,
                    height: 32,
                    borderRadius: 1.75,
                    border: '1px solid var(--palette-divider)',
                    bgcolor: 'background.paper',
                    color: enabled ? 'text.primary' : '#94a3b8',
                    '&:hover': { bgcolor: 'background.neutral', color: 'text.primary' },
                }}
            >
                {enabled ? (
                    <VolumeUpRoundedIcon sx={{ fontSize: 18 }} />
                ) : (
                    <VolumeOffRoundedIcon sx={{ fontSize: 18 }} />
                )}
            </IconButton>
        </Tooltip>
    );
}
