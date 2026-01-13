/**
 * Remotion Root - Entry point for Remotion
 */

import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { VideoComposition } from './VideoComposition';
import { VideoPlan, THEMES } from '../types/video-plan';

// Default video plan for preview/development
const defaultPlan: VideoPlan = {
    durationSec: 10,
    aspectRatio: '16:9',
    themeId: 'midnight',
    scenes: [
        {
            kind: 'landing',
            screenshotIndex: 0,
            durationSec: 4,
            camera: {
                type: 'zoom',
                from: 1.0,
                to: 1.05,
                anchor: 'center'
            },
            headline: 'Build faster',
            sub: 'Ship products your users love'
        },
        {
            kind: 'dashboard',
            screenshotIndex: 1,
            durationSec: 6,
            camera: {
                type: 'zoom',
                from: 1.0,
                to: 1.03,
                anchor: 'center'
            },
            actions: [
                {
                    t: 2,
                    type: 'click',
                    x: 0.5,
                    y: 0.4,
                    tooltip: {
                        title: 'Real-time analytics',
                        body: 'See your metrics update instantly'
                    }
                }
            ]
        }
    ]
};

// Default screenshots for preview
const defaultScreenshots = [
    'https://placehold.co/1920x1080/1a1a2e/ffffff?text=Landing+Page',
    'https://placehold.co/1920x1080/16213e/ffffff?text=Dashboard'
];

// Calculate dimensions from aspect ratio
const getResolution = (aspectRatio: string): { width: number; height: number } => {
    switch (aspectRatio) {
        case '9:16':
            return { width: 1080, height: 1920 };
        case '1:1':
            return { width: 1080, height: 1080 };
        case '16:9':
        default:
            return { width: 1920, height: 1080 };
    }
};

export const RemotionRoot: React.FC = () => {
    // Get video plan from input props or use default
    const plan = (globalThis as any).__VIDEO_PLAN__ || defaultPlan;
    const screenshots = (globalThis as any).__SCREENSHOTS__ || defaultScreenshots;

    const { width, height } = getResolution(plan.aspectRatio);
    const fps = 60;
    const durationInFrames = Math.round(plan.durationSec * fps);

    return (
        <>
            <Composition
                id="SaaSExplainer"
                component={VideoComposition}
                durationInFrames={durationInFrames}
                fps={fps}
                width={width}
                height={height}
                defaultProps={{
                    plan,
                    screenshots
                }}
            />

            {/* Additional composition variants */}
            <Composition
                id="SaaSExplainer-16x9"
                component={VideoComposition}
                durationInFrames={durationInFrames}
                fps={60}
                width={1920}
                height={1080}
                defaultProps={{
                    plan: { ...plan, aspectRatio: '16:9' },
                    screenshots
                }}
            />

            <Composition
                id="SaaSExplainer-9x16"
                component={VideoComposition}
                durationInFrames={durationInFrames}
                fps={60}
                width={1080}
                height={1920}
                defaultProps={{
                    plan: { ...plan, aspectRatio: '9:16' },
                    screenshots
                }}
            />

            <Composition
                id="SaaSExplainer-1x1"
                component={VideoComposition}
                durationInFrames={durationInFrames}
                fps={60}
                width={1080}
                height={1080}
                defaultProps={{
                    plan: { ...plan, aspectRatio: '1:1' },
                    screenshots
                }}
            />
        </>
    );
};

// Register the root component with Remotion
registerRoot(RemotionRoot);

export default RemotionRoot;
