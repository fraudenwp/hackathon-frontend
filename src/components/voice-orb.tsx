'use client';

import { Box, keyframes } from '@mui/material';

// ----------------------------------------------------------------------

const breathe = keyframes`
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.08); }
`;

const speakPulse = keyframes`
  0% { transform: scale(1); }
  25% { transform: scale(1.18); }
  50% { transform: scale(1.05); }
  75% { transform: scale(1.22); }
  100% { transform: scale(1); }
`;

const glowRing = keyframes`
  0% { transform: scale(1); opacity: 0.5; }
  100% { transform: scale(2.2); opacity: 0; }
`;

const idleDrift = keyframes`
  0%, 100% { transform: scale(1); opacity: 0.15; }
  50% { transform: scale(1.3); opacity: 0.25; }
`;

type OrbState = 'idle' | 'connecting' | 'listening' | 'thinking' | 'speaking';

interface VoiceOrbProps {
  state: OrbState;
  onClick: () => void;
  disabled?: boolean;
  size?: number;
}

export default function VoiceOrb({ state, onClick, disabled, size = 120 }: VoiceOrbProps) {
  const isActive = state !== 'idle' && state !== 'connecting';

  const gradients: Record<OrbState, string> = {
    idle: 'radial-gradient(circle at 35% 35%, #334155 0%, #1e293b 50%, #0f172a 100%)',
    connecting: 'radial-gradient(circle at 35% 35%, #475569 0%, #334155 50%, #1e293b 100%)',
    listening: 'radial-gradient(circle at 35% 35%, #38bdf8 0%, #0ea5e9 40%, #0369a1 100%)',
    thinking: 'radial-gradient(circle at 35% 35%, #818cf8 0%, #6366f1 40%, #4338ca 100%)',
    speaking: 'radial-gradient(circle at 35% 35%, #38bdf8 0%, #06b6d4 35%, #0891b2 70%, #0e7490 100%)',
  };

  const getAnimation = () => {
    switch (state) {
      case 'speaking':
        return `${speakPulse} 0.6s ease-in-out infinite`;
      case 'thinking':
        return `${breathe} 2s ease-in-out infinite`;
      case 'listening':
        return `${breathe} 3s ease-in-out infinite`;
      default:
        return 'none';
    }
  };

  return (
    <Box
      onClick={disabled ? undefined : onClick}
      sx={{
        position: 'relative',
        width: size,
        height: size,
        cursor: disabled ? 'default' : 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Glow rings */}
      {isActive && (
        <>
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              borderRadius: '50%',
              background: state === 'speaking'
                ? 'radial-gradient(circle, rgba(56, 189, 248, 0.3) 0%, transparent 70%)'
                : 'radial-gradient(circle, rgba(99, 102, 241, 0.2) 0%, transparent 70%)',
              animation: state === 'speaking'
                ? `${glowRing} 1.2s ease-out infinite`
                : `${idleDrift} 3s ease-in-out infinite`,
            }}
          />
          {state === 'speaking' && (
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(6, 182, 212, 0.25) 0%, transparent 70%)',
                animation: `${glowRing} 1.2s ease-out infinite 0.4s`,
              }}
            />
          )}
        </>
      )}

      {/* Ambient glow behind orb */}
      {isActive && (
        <Box
          sx={{
            position: 'absolute',
            width: size * 0.85,
            height: size * 0.85,
            borderRadius: '50%',
            filter: 'blur(20px)',
            background: state === 'speaking'
              ? 'rgba(56, 189, 248, 0.35)'
              : state === 'thinking'
                ? 'rgba(99, 102, 241, 0.25)'
                : 'rgba(56, 189, 248, 0.15)',
            transition: 'background 0.5s ease',
          }}
        />
      )}

      {/* Main orb */}
      <Box
        sx={{
          width: size * 0.6,
          height: size * 0.6,
          borderRadius: '50%',
          background: gradients[state],
          boxShadow: isActive
            ? state === 'speaking'
              ? '0 0 40px rgba(56, 189, 248, 0.4), inset 0 -4px 12px rgba(0, 0, 0, 0.3)'
              : '0 0 30px rgba(99, 102, 241, 0.3), inset 0 -4px 12px rgba(0, 0, 0, 0.3)'
            : 'inset 0 -4px 12px rgba(0, 0, 0, 0.4), 0 0 20px rgba(0, 0, 0, 0.2)',
          animation: getAnimation(),
          transition: 'background 0.5s ease, box-shadow 0.5s ease',
          position: 'relative',
          zIndex: 2,
          // Glass highlight
          '&::after': {
            content: '""',
            position: 'absolute',
            top: '12%',
            left: '20%',
            width: '35%',
            height: '25%',
            borderRadius: '50%',
            background: 'radial-gradient(ellipse, rgba(255, 255, 255, 0.25) 0%, transparent 100%)',
          },
        }}
      />
    </Box>
  );
}
