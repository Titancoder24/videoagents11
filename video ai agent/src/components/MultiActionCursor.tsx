/**
 * Multi-Action Cursor - Handles cursor movement through multiple click targets
 * This creates smooth, human-like cursor movement between action points
 */

import React from 'react';
import {
    useCurrentFrame,
    useVideoConfig,
    interpolate,
    Easing
} from 'remotion';
import { ClickAction } from '../types/video-plan';

interface MultiActionCursorProps {
    actions: ClickAction[];
    containerWidth: number;
    containerHeight: number;
}

interface CursorPosition {
    x: number;
    y: number;
    isClicking: boolean;
    clickProgress: number;
}

export const MultiActionCursor: React.FC<MultiActionCursorProps> = ({
    actions,
    containerWidth,
    containerHeight
}) => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    if (!actions || actions.length === 0) return null;

    // Calculate cursor position based on current frame
    const getCursorPosition = (): CursorPosition => {
        // Entry animation duration
        const entryDuration = fps * 0.8;

        // Start position (off-screen)
        const startX = -60;
        const startY = containerHeight * 0.4;

        // First target
        const firstAction = actions[0];
        const firstTargetX = firstAction.x * containerWidth;
        const firstTargetY = firstAction.y * containerHeight;

        // Entry phase
        if (frame < entryDuration) {
            const progress = interpolate(
                frame,
                [0, entryDuration],
                [0, 1],
                {
                    easing: Easing.bezier(0.25, 0.1, 0.25, 1),
                    extrapolateRight: 'clamp'
                }
            );

            return {
                x: interpolate(progress, [0, 1], [startX, firstTargetX]),
                y: interpolate(progress, [0, 1], [startY, firstTargetY]),
                isClicking: false,
                clickProgress: 0
            };
        }

        // Calculate action timings
        const pauseBeforeClick = fps * 0.4; // 400ms pause before click
        const clickDuration = fps * 0.3; // 300ms click animation
        const moveToNextDuration = fps * 0.6; // 600ms to move to next target

        let currentTime = entryDuration;

        for (let i = 0; i < actions.length; i++) {
            const action = actions[i];
            const targetX = action.x * containerWidth;
            const targetY = action.y * containerHeight;

            const pauseStart = currentTime;
            const clickStart = pauseStart + pauseBeforeClick;
            const clickEnd = clickStart + clickDuration;

            // Pause before click
            if (frame >= pauseStart && frame < clickStart) {
                return {
                    x: targetX,
                    y: targetY,
                    isClicking: false,
                    clickProgress: 0
                };
            }

            // Click animation
            if (frame >= clickStart && frame < clickEnd) {
                const clickProgress = interpolate(
                    frame,
                    [clickStart, clickEnd],
                    [0, 1],
                    { extrapolateRight: 'clamp' }
                );

                return {
                    x: targetX,
                    y: targetY,
                    isClicking: true,
                    clickProgress
                };
            }

            // Move to next action (if there is one)
            if (i < actions.length - 1) {
                const nextAction = actions[i + 1];
                const nextTargetX = nextAction.x * containerWidth;
                const nextTargetY = nextAction.y * containerHeight;

                const moveStart = clickEnd;
                const moveEnd = moveStart + moveToNextDuration;

                if (frame >= moveStart && frame < moveEnd) {
                    const progress = interpolate(
                        frame,
                        [moveStart, moveEnd],
                        [0, 1],
                        {
                            easing: Easing.bezier(0.4, 0, 0.2, 1),
                            extrapolateRight: 'clamp'
                        }
                    );

                    return {
                        x: interpolate(progress, [0, 1], [targetX, nextTargetX]),
                        y: interpolate(progress, [0, 1], [targetY, nextTargetY]),
                        isClicking: false,
                        clickProgress: 0
                    };
                }

                currentTime = moveEnd;
            } else {
                // After last action, stay in place
                currentTime = clickEnd;
            }
        }

        // Default: stay at last position
        const lastAction = actions[actions.length - 1];
        return {
            x: lastAction.x * containerWidth,
            y: lastAction.y * containerHeight,
            isClicking: false,
            clickProgress: 0
        };
    };

    const position = getCursorPosition();

    // Fade in animation
    const opacity = interpolate(
        frame,
        [0, fps * 0.2],
        [0, 1],
        { extrapolateRight: 'clamp' }
    );

    // Cursor scale on click
    const scale = position.isClicking
        ? interpolate(position.clickProgress, [0, 0.3, 1], [1, 0.85, 1])
        : 1;

    return (
        <div
            style={{
                position: 'absolute',
                left: position.x,
                top: position.y,
                opacity,
                transform: `translate(-4px, -2px) scale(${scale})`,
                pointerEvents: 'none',
                zIndex: 10000
            }}
        >
            {/* Premium macOS-style cursor */}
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
            {position.isClicking && (
                <>
                    <div
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: 40 + position.clickProgress * 60,
                            height: 40 + position.clickProgress * 60,
                            borderRadius: '50%',
                            background: 'rgba(99, 102, 241, 0.3)',
                            transform: 'translate(-50%, -50%)',
                            opacity: 1 - position.clickProgress,
                            pointerEvents: 'none'
                        }}
                    />
                    <div
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: 20 + position.clickProgress * 40,
                            height: 20 + position.clickProgress * 40,
                            borderRadius: '50%',
                            background: 'rgba(99, 102, 241, 0.5)',
                            transform: 'translate(-50%, -50%)',
                            opacity: 1 - position.clickProgress,
                            pointerEvents: 'none'
                        }}
                    />
                </>
            )}
        </div>
    );
};

export default MultiActionCursor;
