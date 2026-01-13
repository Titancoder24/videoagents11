/**
 * Video Renderer - Uses Remotion to render the final video
 */

import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { VideoPlan } from '../types/video-plan';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface RenderOptions {
    plan: VideoPlan;
    screenshotPaths: string[];
    outputPath: string;
    quality?: 'draft' | 'production';
}

export interface RenderResult {
    outputPath: string;
    durationMs: number;
    renderTimeMs: number;
}

/**
 * Render a video from a Video Plan
 */
export async function renderVideo(options: RenderOptions): Promise<RenderResult> {
    const { plan, screenshotPaths, outputPath, quality = 'production' } = options;

    console.log('🎬 Starting video render...');
    const startTime = Date.now();

    // Ensure output directory exists
    const outputDir = path.dirname(outputPath);
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    // Bundle the Remotion project
    console.log('📦 Bundling Remotion project...');
    const bundleLocation = await bundle({
        entryPoint: path.resolve(__dirname, '../remotion/Root.tsx'),
        webpackOverride: (config) => {
            return {
                ...config,
                resolve: {
                    ...config.resolve,
                    alias: {
                        ...config.resolve?.alias,
                    }
                }
            };
        }
    });

    // Select the composition
    const compositionId = getCompositionId(plan.aspectRatio);

    console.log(`🎞️ Selecting composition: ${compositionId}`);
    const composition = await selectComposition({
        serveUrl: bundleLocation,
        id: compositionId,
        inputProps: {
            plan,
            screenshots: screenshotPaths
        }
    });

    // Render configuration based on quality
    const crf = quality === 'draft' ? 28 : 18;
    const codec = 'h264';

    console.log(`🎥 Rendering ${plan.durationSec}s video at 60fps...`);
    console.log(`   Resolution: ${composition.width}x${composition.height}`);
    console.log(`   Quality: ${quality} (CRF ${crf})`);

    // Render the video
    await renderMedia({
        composition,
        serveUrl: bundleLocation,
        codec,
        outputLocation: outputPath,
        inputProps: {
            plan,
            screenshots: screenshotPaths
        },
        crf,
        onProgress: ({ progress }) => {
            const pct = Math.round(progress * 100);
            process.stdout.write(`\r   Progress: ${pct}%`);
        }
    });

    console.log('\n✅ Video rendered successfully!');

    const renderTimeMs = Date.now() - startTime;
    const durationMs = plan.durationSec * 1000;

    console.log(`   Output: ${outputPath}`);
    console.log(`   Render time: ${(renderTimeMs / 1000).toFixed(1)}s`);

    return {
        outputPath,
        durationMs,
        renderTimeMs
    };
}

/**
 * Get composition ID based on aspect ratio
 */
function getCompositionId(aspectRatio: string): string {
    switch (aspectRatio) {
        case '9:16':
            return 'SaaSExplainer-9x16';
        case '1:1':
            return 'SaaSExplainer-1x1';
        case '16:9':
        default:
            return 'SaaSExplainer-16x9';
    }
}

/**
 * Quick draft render for preview
 */
export async function renderDraft(options: Omit<RenderOptions, 'quality'>): Promise<RenderResult> {
    return renderVideo({ ...options, quality: 'draft' });
}

export default {
    renderVideo,
    renderDraft
};
