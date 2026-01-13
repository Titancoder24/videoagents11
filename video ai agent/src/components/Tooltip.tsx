/**
 * Tooltip Overlay Component - Premium glassmorphism style
 */

import React from 'react';
import {
    useCurrentFrame,
    useVideoConfig,
    interpolate,
    spring,
    Easing
} from 'remotion';
import { Tooltip as TooltipData, Theme } from '../types/video-plan';

interface TooltipProps {
    tooltip: TooltipData;
    x: number; // Pixel position
    y: number; // Pixel position
    appearFrame: number;
    theme: Theme;
    containerWidth: number;
    containerHeight: number;
}

export const Tooltip: React.FC<TooltipProps> = ({
    tooltip,
    x,
    y,
    appearFrame,
    theme,
    containerWidth,
    containerHeight
}) => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    const framesSinceAppear = frame - appearFrame;

    // Don't render before appearance
    if (framesSinceAppear < 0) return null;

    // Spring animation for appearance
    const springProgress = spring({
        frame: framesSinceAppear,
        fps,
        config: {
            damping: 20,
            stiffness: 150,
            mass: 0.8
        }
    });

    // Fade in
    const opacity = interpolate(
        framesSinceAppear,
        [0, fps * 0.2],
        [0, 1],
        { extrapolateRight: 'clamp' }
    );

    // Scale from center
    const scale = interpolate(
        springProgress,
        [0, 1],
        [0.8, 1],
        { extrapolateRight: 'clamp' }
    );

    // Y offset for floating effect
    const yOffset = interpolate(
        springProgress,
        [0, 1],
        [10, 0],
        { extrapolateRight: 'clamp' }
    );

    // Determine tooltip position (avoid edges)
    let tooltipX = x + 20;
    let tooltipY = y - 40;

    const tooltipWidth = 280;
    const tooltipHeight = 100;

    // Adjust if too close to edges
    if (tooltipX + tooltipWidth > containerWidth - 20) {
        tooltipX = x - tooltipWidth - 20;
    }
    if (tooltipY < 20) {
        tooltipY = y + 40;
    }
    if (tooltipY + tooltipHeight > containerHeight - 20) {
        tooltipY = containerHeight - tooltipHeight - 20;
    }

    return (
        <div
            style={{
                position: 'absolute',
                left: tooltipX,
                top: tooltipY + yOffset,
                opacity,
                transform: `scale(${scale})`,
                transformOrigin: 'left top',
                pointerEvents: 'none',
                zIndex: 9999
            }}
        >
            <div
                style={{
                    background: theme.colors.surface,
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)',
                    borderRadius: theme.borderRadius,
                    padding: '20px 24px',
                    boxShadow: theme.shadow,
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    maxWidth: tooltipWidth,
                    minWidth: 200
                }}
            >
                {/* Title */}
                <div
                    style={{
                        fontFamily: theme.fonts.heading,
                        fontSize: 18,
                        fontWeight: 600,
                        color: theme.colors.text,
                        marginBottom: 8,
                        letterSpacing: '-0.02em',
                        lineHeight: 1.3
                    }}
                >
                    {tooltip.title}
                </div>

                {/* Body */}
                <div
                    style={{
                        fontFamily: theme.fonts.body,
                        fontSize: 14,
                        fontWeight: 400,
                        color: theme.colors.textMuted,
                        lineHeight: 1.5,
                        letterSpacing: '0'
                    }}
                >
                    {tooltip.body}
                </div>

                {/* Accent line */}
                <div
                    style={{
                        position: 'absolute',
                        left: 0,
                        top: 16,
                        bottom: 16,
                        width: 3,
                        background: `linear-gradient(180deg, ${theme.colors.primary}, ${theme.colors.secondary})`,
                        borderRadius: 2
                    }}
                />
            </div>
        </div>
    );
};

export default Tooltip;
