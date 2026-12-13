import { useId } from 'react';
import Box from '@mui/material/Box';
import { keyframes } from '@mui/material/styles';

// Friendly double-wave on the waving hand (pivoted inside the sleeve cuff)
const waveHand = keyframes`
    0%, 100% { transform: rotate(0deg); }
    12% { transform: rotate(10deg); }
    24% { transform: rotate(-8deg); }
    36% { transform: rotate(8deg); }
    48% { transform: rotate(-4deg); }
    64% { transform: rotate(2deg); }
    82% { transform: rotate(-2deg); }
`;

// Excited quick wave when hovered or when switching advice
const waveGreet = keyframes`
    0% { transform: rotate(0deg); }
    20% { transform: rotate(14deg); }
    45% { transform: rotate(-10deg); }
    70% { transform: rotate(11deg); }
    88% { transform: rotate(-4deg); }
    100% { transform: rotate(0deg); }
`;

// Calm expressive sway on the staff hand when not pointing at a specific To-Do step
const staffIdle = keyframes`
    0%, 100% { transform: rotate(0deg); }
    28% { transform: rotate(-3.2deg); }
    62% { transform: rotate(2.4deg); }
    84% { transform: rotate(-1.2deg); }
`;

// Proud double-tap gesture when presenting a new weakness with the wooden stick
const stickPresent = keyframes`
    0% { transform: rotate(8deg); }
    24% { transform: rotate(-7deg); }
    46% { transform: rotate(2deg); }
    68% { transform: rotate(-6deg); }
    100% { transform: rotate(0deg); }
`;

// Gentle ongoing stick-pointing motion while presenting
const stickPointIdle = keyframes`
    0%, 100% { transform: rotate(0deg); }
    35% { transform: rotate(-4deg); }
    65% { transform: rotate(2deg); }
`;

// Expressive eye movement while presenting: looks toward the shown card, glances at user, repeats
const eyesPresent = keyframes`
    0%, 34% { transform: translate(-3.2px, -0.4px); }
    44%, 64% { transform: translate(0px, 0px); }
    74%, 92% { transform: translate(-3.0px, 1.0px); }
    100% { transform: translate(-3.2px, -0.4px); }
`;

// Subtle breathing in place (boots remain planted)
const gentleBreathe = keyframes`
    0%, 100% { transform: scaleY(1); }
    50% { transform: scaleY(1.012); }
`;

// Expressive idle eye movement when not locked onto a To-Do step
const eyesLookIdle = keyframes`
    0%, 24% { transform: translate(0px, 0px); }
    32%, 50% { transform: translate(3.0px, -0.5px); }
    56%, 64% { transform: translate(2.0px, -1.6px); }
    70%, 82% { transform: translate(0px, 0px); }
    86%, 93% { transform: translate(-2.0px, 0.6px); }
    100% { transform: translate(0px, 0px); }
`;

// Natural blinking eyelid sweep (upper lid closes down smoothly)
const eyeBlink = keyframes`
    0%, 44%, 49%, 89%, 94%, 100% { transform: scaleY(0); }
    46.5%, 91.5% { transform: scaleY(1); }
`;

// Pointing angles (in local un-mirrored SVG coords around shoulder 198, 340):
// When mirrored to face right, negative local angles tilt the wooden stick outward to show each weakness.
const STICK_POINT_ANGLES = [-16, -23, -30];

type MuleMentorMascotProps = {
    /** 'full' shows the whole standing mascot with hands + eyes; 'avatar' crops to head + blinking/looking eyes */
    variant?: 'full' | 'avatar';
    /** Facing direction: 'right' mirrors the mascot so his wooden stick points directly at the To-Do list on his right */
    facing?: 'left' | 'right';
    /** Active To-Do index (0, 1, 2) the mascot points at with his wooden stick and tracks with his eyes */
    pointStep?: number | null;
    /** Increment or change this key to replay a friendly greeting wave */
    greetKey?: string | number;
    width?: number | string | { xs?: number | string; sm?: number | string };
    height?: number | string | { xs?: number | string; sm?: number | string };
};

export function MuleMentorMascot({
    variant = 'full',
    facing,
    pointStep = null,
    greetKey,
    width,
    height,
}: MuleMentorMascotProps) {
    const uid = useId().replace(/:/g, '');
    const leftClipId = `mule-left-eye-${uid}`;
    const rightClipId = `mule-right-eye-${uid}`;
    const irisGradId = `mule-iris-grad-${uid}`;
    const lidGradId = `mule-lid-grad-${uid}`;

    const isAvatar = variant === 'avatar';
    const isPointing = !isAvatar && pointStep !== null && pointStep !== undefined;
    const resolvedFacing = facing ?? (isPointing ? 'right' : 'left');
    const mirrored = resolvedFacing === 'right';

    const clampedStep = isPointing
        ? Math.max(0, Math.min(STICK_POINT_ANGLES.length - 1, pointStep % STICK_POINT_ANGLES.length))
        : 0;
    const stickAngle = isPointing ? STICK_POINT_ANGLES[clampedStep] : 0;

    const viewBox = isAvatar ? '148 34 236 236' : '0 0 542 720';

    return (
        <Box
            sx={{
                position: 'relative',
                width: width ?? (isAvatar ? 46 : { xs: 128, sm: 156 }),
                height: height ?? (isAvatar ? 46 : { xs: 168, sm: 204 }),
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                cursor: isAvatar ? 'default' : 'pointer',
                userSelect: 'none',
                '&:hover .mule-wave-arm': {
                    animation: `${waveGreet} 0.95s ease-in-out 1, ${waveHand} 3.8s ease-in-out 0.95s infinite`,
                },
                '@media (prefers-reduced-motion: reduce)': {
                    '& *': {
                        animation: 'none !important',
                        transition: 'none !important',
                    },
                },
            }}
        >
            <Box
                component="svg"
                viewBox={viewBox}
                role="img"
                aria-label="Mule Chess Mentor"
                sx={{
                    width: '100%',
                    height: '100%',
                    overflow: 'visible',
                    display: 'block',
                    filter: isAvatar
                        ? 'drop-shadow(0 2px 4px rgba(15, 23, 42, 0.16))'
                        : 'drop-shadow(0 8px 14px rgba(0, 0, 0, 0.28))',
                }}
            >
                <defs>
                    {/* Exact eye opening clip paths */}
                    <clipPath id={leftClipId}>
                        <ellipse cx="217.8" cy="182.8" rx="6.5" ry="8.7" />
                    </clipPath>
                    <clipPath id={rightClipId}>
                        <ellipse cx="273.0" cy="187.2" rx="11.9" ry="9.7" />
                    </clipPath>

                    {/* Warm chestnut iris gradient matching original artwork */}
                    <radialGradient id={irisGradId} cx="46%" cy="46%" r="54%">
                        <stop offset="0%" stopColor="#9c5522" />
                        <stop offset="68%" stopColor="#723813" />
                        <stop offset="100%" stopColor="#3b1908" />
                    </radialGradient>

                    {/* Warm eyelid fur gradient */}
                    <linearGradient id={lidGradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#b97d4b" />
                        <stop offset="78%" stopColor="#9a5f33" />
                        <stop offset="100%" stopColor="#3a2011" />
                    </linearGradient>
                </defs>

                {/* Optional horizontal mirror so he faces right & points his stick at the To-Do list */}
                <g transform={mirrored ? 'translate(542, 0) scale(-1, 1)' : undefined}>
                    {/* Subtle breathing root anchored at the boots */}
                    <Box
                        component="g"
                        sx={{
                            transformBox: 'view-box',
                            transformOrigin: '271px 675px',
                            animation: isAvatar ? 'none' : `${gentleBreathe} 3.6s ease-in-out infinite`,
                        }}
                    >
                        {/* LAYER 1: Stick arm (rotates smoothly to point at active To-Do step + subtle tap!) */}
                        {!isAvatar && (
                            <Box
                                component="g"
                                sx={{
                                    transformBox: 'view-box',
                                    transformOrigin: '198px 340px',
                                    transform: isPointing ? `rotate(${stickAngle}deg)` : undefined,
                                    transition: isPointing
                                        ? 'transform 0.65s cubic-bezier(0.34, 1.56, 0.64, 1)'
                                        : undefined,
                                    animation: isPointing
                                        ? 'none'
                                        : `${staffIdle} 4.2s ease-in-out infinite`,
                                }}
                            >
                                <Box
                                    key={isPointing ? `stick-present-${clampedStep}-${greetKey ?? ''}` : 'stick-idle'}
                                    component="g"
                                    sx={{
                                        transformBox: 'view-box',
                                        transformOrigin: '198px 340px',
                                        animation: isPointing
                                            ? `${stickPresent} 1.05s ease-in-out 1, ${stickPointIdle} 3.6s ease-in-out 1.05s infinite`
                                            : 'none',
                                    }}
                                >
                                    <image
                                        href="/assets/images/mule-mentor-arm-staff.png"
                                        x="0"
                                        y="0"
                                        width="542"
                                        height="720"
                                    />
                                </Box>
                            </Box>
                        )}

                        {/* LAYER 2: Waving forearm + hoof (tucked inside cream sleeve cuff) */}
                        {!isAvatar && (
                            <Box
                                key={`wave-${greetKey ?? 'init'}`}
                                className="mule-wave-arm"
                                component="g"
                                sx={{
                                    transformBox: 'view-box',
                                    transformOrigin: '402px 332px',
                                    animation: `${waveGreet} 0.9s ease-in-out 1, ${waveHand} 3.8s ease-in-out 0.9s infinite`,
                                }}
                            >
                                <image
                                    href="/assets/images/mule-mentor-arm-wave.png"
                                    x="0"
                                    y="0"
                                    width="542"
                                    height="720"
                                />
                            </Box>
                        )}

                        {/* LAYER 3: Torso, head, vest, hat, boots & clean white eye sclera */}
                        <image
                            href="/assets/images/mule-mentor-body.png"
                            x="0"
                            y="0"
                            width="542"
                            height="720"
                        />

                        {/* LAYER 4: Animated Left Eye (glances at active weakness & back to user + blinks) */}
                        <g clipPath={`url(#${leftClipId})`}>
                            <Box
                                component="g"
                                sx={{
                                    animation: isPointing
                                        ? `${eyesPresent} 5.6s ease-in-out infinite`
                                        : `${eyesLookIdle} 6.5s ease-in-out infinite`,
                                }}
                            >
                                <ellipse cx="218.8" cy="183.0" rx="5.1" ry="6.9" fill={`url(#${irisGradId})`} />
                                <ellipse cx="219.1" cy="182.8" rx="2.9" ry="4.1" fill="#170b05" />
                                <circle cx="217.5" cy="180.0" r="1.45" fill="#ffffff" />
                                <circle cx="220.4" cy="185.6" r="0.7" fill="#f5d7b8" opacity="0.55" />
                            </Box>
                            <Box
                                component="rect"
                                x="209"
                                y="173"
                                width="18"
                                height="21"
                                fill={`url(#${lidGradId})`}
                                sx={{
                                    transformBox: 'view-box',
                                    transformOrigin: '218px 173px',
                                    animation: `${eyeBlink} 4.6s ease-in-out infinite`,
                                }}
                            />
                        </g>

                        {/* LAYER 5: Animated Right Eye (glances at active weakness & back to user + blinks) */}
                        <g clipPath={`url(#${rightClipId})`}>
                            <Box
                                component="g"
                                sx={{
                                    animation: isPointing
                                        ? `${eyesPresent} 5.6s ease-in-out infinite`
                                        : `${eyesLookIdle} 6.5s ease-in-out infinite`,
                                }}
                            >
                                <ellipse cx="273.6" cy="187.4" rx="7.8" ry="8.1" fill={`url(#${irisGradId})`} />
                                <ellipse cx="274.0" cy="187.2" rx="4.4" ry="4.7" fill="#170b05" />
                                <circle cx="271.2" cy="184.0" r="2.0" fill="#ffffff" />
                                <circle cx="276.6" cy="190.4" r="0.95" fill="#f5d7b8" opacity="0.55" />
                            </Box>
                            <Box
                                component="rect"
                                x="259"
                                y="176"
                                width="28"
                                height="23"
                                fill={`url(#${lidGradId})`}
                                sx={{
                                    transformBox: 'view-box',
                                    transformOrigin: '273px 176px',
                                    animation: `${eyeBlink} 4.6s ease-in-out infinite`,
                                }}
                            />
                        </g>
                    </Box>
                </g>
            </Box>
        </Box>
    );
}
