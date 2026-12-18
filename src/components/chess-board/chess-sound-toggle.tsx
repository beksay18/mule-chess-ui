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

export function ChessSoundToggle() {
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

    return (
        <Tooltip title={enabled ? 'Mute board sounds' : 'Enable board sounds'} arrow>
            <IconButton
                size="small"
                onClick={handleToggle}
                aria-label={enabled ? 'Mute board sounds' : 'Enable board sounds'}
                sx={{
                    width: 32,
                    height: 32,
                    borderRadius: 1.75,
                    border: '1px solid #e2e8f0',
                    bgcolor: '#ffffff',
                    color: enabled ? '#0f172a' : '#94a3b8',
                    '&:hover': { bgcolor: '#f8fafc', color: '#0f172a' },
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
