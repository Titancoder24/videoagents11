/**
 * Cursor Component - Premium, human-like cursor animation
 */

import React from 'react';
import {
    useCurrentFrame,
    useVideoConfig,
    interpolate,
    spring,
    Easing
} from 'remotion';

interface CursorProps {
    startX: number;
    startY: number;
    endX: number;
    endY: number;
    clickTime?: number; // Frame when click happens
    visible?: boolean;
}

export const Cursor: React.FC<CursorProps> = ({
    startX,
    startY,
    endX,
    endY,
    clickTime,
    visible = true
}) => {
    const frame = useCurrentFrame();
    const { fps, durationInFrames } = useVideoConfig();

    if (!visible) return null;

    // Calculate cursor position with human-like easing
    const moveDuration = Math.min(durationInFrames * 0.4, fps * 1.5); // Max 1.5 seconds for movement

    const x = interpolate(
        frame,
        [0, moveDuration],
        [startX, endX],
        {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.bezier(0.25, 0.1, 0.25, 1) // Natural human movement
        }
    );

    const y = interpolate(
        frame,
        [0, moveDuration],
        [startY, endY],
        {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.bezier(0.25, 0.1, 0.25, 1)
        }
    );

    // Cursor opacity - fade in from off-screen
    const opacity = interpolate(
        frame,
        [0, fps * 0.3],
        [0, 1],
        { extrapolateRight: 'clamp' }
    );

    // Click ripple effect
    const isClicking = clickTime && frame >= clickTime && frame < clickTime + fps * 0.5;
    const clickProgress = clickTime
        ? interpolate(
            frame,
            [clickTime, clickTime + fps * 0.5],
            [0, 1],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
        )
        : 0;

    // Cursor scale on click
    const cursorScale = spring({
        frame: clickTime ? frame - clickTime : 0,
        fps,
        config: {
            damping: 15,
            stiffness: 200,
            mass: 0.5
        }
    });

    const scale = clickTime && frame >= clickTime && frame < clickTime + fps * 0.15
        ? 0.85
        : 1;

    return (
        <div
            style={{
                position: 'absolute',
                left: x,
                top: y,
                opacity,
                transform: `translate(-4px, -2px) scale(${scale})`,
                pointerEvents: 'none',
                zIndex: 10000
            }}
        >
            {/* Cursor SVG - Premium macOS style */}
            <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                style={{
                    filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
                }}
            >
                <path
                    d="M5.5 3.21V20.8c0 .45.54.67.85.35l4.86-4.86a.5.5 0 0 1 .35-.15h6.87c.48 0 .72-.58.38-.92L6.35 2.78a.5.5 0 0 0-.85.43z"
                    fill="#ffffff"
                    stroke="#000000"
                    strokeWidth="1"
                    strokeLinejoin="round"
                />
            </svg>

            {/* Click ripple effect */}
            {isClicking && (
                <>
                    <div
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: 40 + clickProgress * 60,
                            height: 40 + clickProgress * 60,
                            borderRadius: '50%',
                            background: 'rgba(99, 102, 241, 0.3)',
                            transform: 'translate(-50%, -50%)',
                            opacity: 1 - clickProgress,
                            pointerEvents: 'none'
                        }}
                    />
                    <div
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: 20 + clickProgress * 40,
                            height: 20 + clickProgress * 40,
                            borderRadius: '50%',
                            background: 'rgba(99, 102, 241, 0.5)',
                            transform: 'translate(-50%, -50%)',
                            opacity: 1 - clickProgress,
                            pointerEvents: 'none'
                        }}
                    />
                </>
            )}
        </div>
    );
};

export default Cursor;
