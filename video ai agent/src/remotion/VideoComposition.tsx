/**
 * Main Video Composition - Orchestrates all scenes into a cinematic video
 */

import React, { useMemo } from 'react';
import {
    useCurrentFrame,
    useVideoConfig,
    Sequence,
    AbsoluteFill
} from 'remotion';
import { VideoPlan, Theme, THEMES } from '../types/video-plan';
import { Scene } from '../components/Scene';

interface VideoCompositionProps {
    plan: VideoPlan;
    screenshots: string[]; // Array of screenshot URLs/paths
}

export const VideoComposition: React.FC<VideoCompositionProps> = ({
    plan,
    screenshots
}) => {
    const { fps, width, height } = useVideoConfig();

    // Get theme
    const theme: Theme = THEMES[plan.themeId] || THEMES.midnight;

    // Calculate scene timings
    const sceneTimings = useMemo(() => {
        let currentFrame = 0;

        return plan.scenes.map((scene, index) => {
            const startFrame = currentFrame;
            const durationFrames = Math.round(scene.durationSec * fps);

            // Add breathing space between scenes (except first)
            const breathingFrames = index > 0 ? Math.round(fps * 0.4) : 0;

            currentFrame += durationFrames + breathingFrames;

            return {
                scene,
                startFrame: startFrame + breathingFrames,
                durationFrames,
                screenshotSrc: screenshots[scene.screenshotIndex]
            };
        });
    }, [plan.scenes, fps, screenshots]);

    return (
        <AbsoluteFill
            style={{
                background: theme.colors.background
            }}
        >
            {/* Render each scene as a Sequence */}
            {sceneTimings.map((timing, index) => (
                <Sequence
                    key={index}
                    from={timing.startFrame}
                    durationInFrames={timing.durationFrames}
                    name={`Scene ${index + 1}: ${timing.scene.kind}`}
                >
                    <Scene
                        scene={timing.scene}
                        screenshotSrc={timing.screenshotSrc}
                        theme={theme}
                    />
                </Sequence>
            ))}

            {/* Global vignette overlay */}
            <AbsoluteFill
                style={{
                    background: 'radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.15) 100%)',
                    pointerEvents: 'none'
                }}
            />
        </AbsoluteFill>
    );
};

export default VideoComposition;
