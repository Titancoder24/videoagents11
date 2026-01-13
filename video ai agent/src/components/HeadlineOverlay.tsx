/**
 * Headline Overlay Component - For landing page scenes
 */

import React from 'react';
import {
    useCurrentFrame,
    useVideoConfig,
    interpolate,
    spring
} from 'remotion';
import { Theme } from '../types/video-plan';

interface HeadlineOverlayProps {
    headline: string;
    subtext?: string | null;
    theme: Theme;
    position?: 'center' | 'bottom-left' | 'bottom-center';
}

export const HeadlineOverlay: React.FC<HeadlineOverlayProps> = ({
    headline,
    subtext,
    theme,
    position = 'center'
}) => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    // Staggered animation for headline and subtext
    const headlineSpring = spring({
        frame,
        fps,
        config: {
            damping: 25,
            stiffness: 100,
            mass: 1
        }
    });

    const subtextSpring = spring({
        frame: frame - fps * 0.15, // Slight delay
        fps,
        config: {
            damping: 25,
            stiffness: 100,
            mass: 1
        }
    });

    // Headline animation
    const headlineOpacity = interpolate(headlineSpring, [0, 1], [0, 1]);
    const headlineY = interpolate(headlineSpring, [0, 1], [30, 0]);

    // Subtext animation
    const subtextOpacity = subtext
        ? interpolate(subtextSpring, [0, 1], [0, 1], { extrapolateLeft: 'clamp' })
        : 0;
    const subtextY = subtext
        ? interpolate(subtextSpring, [0, 1], [20, 0], { extrapolateLeft: 'clamp' })
        : 0;

    // Position styles
    const positionStyles: React.CSSProperties = {
        center: {
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center' as const
        },
        'bottom-left': {
            left: 80,
            bottom: 80,
            textAlign: 'left' as const
        },
        'bottom-center': {
            left: '50%',
            bottom: 80,
            transform: 'translateX(-50%)',
            textAlign: 'center' as const
        }
    }[position];

    return (
        <div
            style={{
                position: 'absolute',
                ...positionStyles,
                zIndex: 9000,
                pointerEvents: 'none'
            }}
        >
            {/* Headline */}
            <div
                style={{
                    fontFamily: theme.fonts.heading,
                    fontSize: 64,
                    fontWeight: 700,
                    color: theme.colors.text,
                    letterSpacing: '-0.03em',
                    lineHeight: 1.1,
                    opacity: headlineOpacity,
                    transform: `translateY(${headlineY}px)`,
                    textShadow: '0 4px 30px rgba(0, 0, 0, 0.3)',
                    maxWidth: 800
                }}
            >
                {headline}
            </div>

            {/* Subtext */}
            {subtext && (
                <div
                    style={{
                        fontFamily: theme.fonts.body,
                        fontSize: 24,
                        fontWeight: 400,
                        color: theme.colors.textMuted,
                        letterSpacing: '0',
                        lineHeight: 1.5,
                        opacity: subtextOpacity,
                        transform: `translateY(${subtextY}px)`,
                        marginTop: 16,
                        textShadow: '0 2px 15px rgba(0, 0, 0, 0.2)',
                        maxWidth: 600
                    }}
                >
                    {subtext}
                </div>
            )}

            {/* Subtle gradient overlay for text readability */}
            <div
                style={{
                    position: 'fixed',
                    inset: 0,
                    background: position === 'center'
                        ? 'radial-gradient(ellipse at center, rgba(0,0,0,0.4) 0%, transparent 70%)'
                        : 'linear-gradient(to top, rgba(0,0,0,0.5) 0%, transparent 50%)',
                    zIndex: -1,
                    pointerEvents: 'none'
                }}
            />
        </div>
    );
};

export default HeadlineOverlay;
