/**
 * Scene Component - Renders a single scene with all its elements
 * Supports both landing pages and dashboard scenes with cursor interactions
 */

import React, { useMemo } from 'react';
import {
    useCurrentFrame,
    useVideoConfig,
    Img,
    interpolate
} from 'remotion';
import { Scene as SceneData, Theme } from '../types/video-plan';
import { CameraController } from './CameraController';
import { MultiActionCursor } from './MultiActionCursor';
import { Tooltip } from './Tooltip';
import { HeadlineOverlay } from './HeadlineOverlay';

interface SceneProps {
    scene: SceneData;
    screenshotSrc: string;
    theme: Theme;
}

export const Scene: React.FC<SceneProps> = ({
    scene,
    screenshotSrc,
    theme
}) => {
    const frame = useCurrentFrame();
    const { fps, width, height } = useVideoConfig();

    // Calculate tooltip appearance frames based on cursor timing
    const tooltipFrames = useMemo(() => {
        if (scene.kind !== 'dashboard' || !scene.actions?.length) {
            return [];
        }

        const entryDuration = fps * 0.8;
        const pauseBeforeClick = fps * 0.4;
        const clickDuration = fps * 0.3;
        const moveToNextDuration = fps * 0.6;

        let currentTime = entryDuration;
        const frames: number[] = [];

        for (let i = 0; i < scene.actions.length; i++) {
            // Tooltip appears after click starts
            const clickStart = currentTime + pauseBeforeClick;
            frames.push(clickStart + fps * 0.1); // Slight delay after click

            // Update time for next action
            currentTime = clickStart + clickDuration + moveToNextDuration;
        }

        return frames;
    }, [scene, fps]);

    // Scene fade in/out
    const sceneFrames = scene.durationSec * fps;
    const fadeInEnd = fps * 0.3;
    const fadeOutStart = sceneFrames - fps * 0.3;

    const opacity = interpolate(
        frame,
        [0, fadeInEnd, fadeOutStart, sceneFrames],
        [0, 1, 1, 0],
        { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
    );

    return (
        <div
            style={{
                width,
                height,
                position: 'relative',
                overflow: 'hidden',
                background: theme.colors.background,
                opacity
            }}
        >
            {/* Camera-controlled screenshot */}
            <CameraController
                camera={scene.camera}
                containerWidth={width}
                containerHeight={height}
            >
                <Img
                    src={screenshotSrc}
                    style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover'
                    }}
                />
            </CameraController>

            {/* Headline overlay for landing scenes */}
            {scene.kind === 'landing' && scene.headline && (
                <HeadlineOverlay
                    headline={scene.headline}
                    subtext={scene.sub}
                    theme={theme}
                    position="center"
                />
            )}

            {/* Multi-action cursor for dashboard scenes */}
            {scene.kind === 'dashboard' && scene.actions && scene.actions.length > 0 && (
                <MultiActionCursor
                    actions={scene.actions}
                    containerWidth={width}
                    containerHeight={height}
                />
            )}

            {/* Tooltips for dashboard scenes */}
            {scene.kind === 'dashboard' && scene.actions?.map((action, index) => {
                const appearFrame = tooltipFrames[index] || fps;

                return (
                    <Tooltip
                        key={index}
                        tooltip={action.tooltip}
                        x={action.x * width}
                        y={action.y * height}
                        appearFrame={appearFrame}
                        theme={theme}
                        containerWidth={width}
                        containerHeight={height}
                    />
                );
            })}

            {/* Vignette overlay for cinematic feel */}
            <div
                style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.3) 100%)',
                    pointerEvents: 'none'
                }}
            />
        </div>
    );
};

export default Scene;
