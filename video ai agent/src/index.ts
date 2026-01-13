/**
 * Video Engine - Main orchestrator for the AI video generation system
 * 
 * This is the entry point for generating videos from screenshots.
 * It coordinates the AI Agent and Remotion renderer.
 */

import { VideoAgent, createVideoAgent } from './agent';
import { loadScreenshots, prepareScreenshotsForRemotion } from './utils/screenshots';
import { renderVideo, RenderResult } from './utils/renderer';
import {
    VideoPlan,
    VideoGenerationInput,
    VideoGenerationOutput,
    AspectRatio
} from './types/video-plan';
import path from 'path';
import fs from 'fs';

export interface VideoEngineConfig {
    apiKey: string;
    outputDir?: string;
    quality?: 'draft' | 'production';
}

export class VideoEngine {
    private agent: VideoAgent;
    private outputDir: string;
    private quality: 'draft' | 'production';

    constructor(config: VideoEngineConfig) {
        this.agent = createVideoAgent(config.apiKey);
        this.outputDir = config.outputDir || path.resolve(process.cwd(), 'out');
        this.quality = config.quality || 'production';

        // Ensure output directory exists
        if (!fs.existsSync(this.outputDir)) {
            fs.mkdirSync(this.outputDir, { recursive: true });
        }
    }

    /**
     * Generate a video from screenshots
     * 
     * @param input - Screenshots as file paths, directory, or Screenshot objects
     * @param options - Optional overrides for aspect ratio, theme, etc.
     */
    async generate(
        input: string | string[],
        options?: {
            aspectRatio?: AspectRatio;
            themeId?: string;
            outputFilename?: string;
        }
    ): Promise<VideoGenerationOutput> {
        const startTime = Date.now();

        console.log('═══════════════════════════════════════════════');
        console.log('  🎬 SaaS Video Engine - Starting Generation');
        console.log('═══════════════════════════════════════════════\n');

        // Step 1: Load screenshots
        console.log('📷 Step 1: Loading screenshots...');
        const screenshots = await loadScreenshots(input);

        // Step 2: Generate Video Plan with AI
        console.log('\n🤖 Step 2: AI Agent generating Video Plan...');
        const generationInput: VideoGenerationInput = {
            screenshots,
            aspectRatio: options?.aspectRatio,
            themeId: options?.themeId
        };

        const plan = await this.agent.generateVideoPlan(generationInput);

        // Apply any overrides
        if (options?.aspectRatio) {
            plan.aspectRatio = options.aspectRatio;
        }
        if (options?.themeId && plan.themeId !== options.themeId) {
            console.log(`   Overriding theme: ${plan.themeId} → ${options.themeId}`);
            plan.themeId = options.themeId;
        }

        // Save the plan for reference
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const planPath = path.join(this.outputDir, `plan-${timestamp}.json`);
        fs.writeFileSync(planPath, JSON.stringify(plan, null, 2));
        console.log(`\n📋 Video Plan saved: ${planPath}`);

        // Step 3: Prepare screenshots for Remotion
        console.log('\n🖼️ Step 3: Preparing screenshots for rendering...');
        const screenshotPaths = await prepareScreenshotsForRemotion(
            screenshots,
            this.outputDir
        );

        // Step 4: Render the video
        console.log('\n🎥 Step 4: Rendering video with Remotion...');
        const outputFilename = options?.outputFilename || `video-${timestamp}.mp4`;
        const outputPath = path.join(this.outputDir, outputFilename);

        const renderResult = await renderVideo({
            plan,
            screenshotPaths,
            outputPath,
            quality: this.quality
        });

        // Done!
        const totalTime = Date.now() - startTime;

        console.log('\n═══════════════════════════════════════════════');
        console.log('  ✅ Video Generation Complete!');
        console.log('═══════════════════════════════════════════════');
        console.log(`  📹 Output: ${renderResult.outputPath}`);
        console.log(`  ⏱️ Total time: ${(totalTime / 1000).toFixed(1)}s`);
        console.log(`  🎬 Duration: ${plan.durationSec}s`);
        console.log(`  🎨 Theme: ${plan.themeId}`);
        console.log('═══════════════════════════════════════════════\n');

        return {
            plan,
            outputPath: renderResult.outputPath,
            durationMs: renderResult.durationMs,
            metadata: {
                generatedAt: new Date().toISOString(),
                model: 'google/gemini-3-pro-preview',
                renderTimeMs: renderResult.renderTimeMs
            }
        };
    }

    /**
     * Generate just the Video Plan without rendering
     * Useful for review or debugging
     */
    async generatePlanOnly(
        input: string | string[],
        options?: {
            aspectRatio?: AspectRatio;
            themeId?: string;
        }
    ): Promise<VideoPlan> {
        console.log('📷 Loading screenshots...');
        const screenshots = await loadScreenshots(input);

        console.log('🤖 Generating Video Plan...');
        const plan = await this.agent.generateVideoPlan({
            screenshots,
            aspectRatio: options?.aspectRatio,
            themeId: options?.themeId
        });

        return plan;
    }

    /**
     * Render a video from an existing Video Plan
     */
    async renderFromPlan(
        plan: VideoPlan,
        screenshotPaths: string[],
        outputFilename?: string
    ): Promise<RenderResult> {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = outputFilename || `video-${timestamp}.mp4`;
        const outputPath = path.join(this.outputDir, filename);

        return renderVideo({
            plan,
            screenshotPaths,
            outputPath,
            quality: this.quality
        });
    }
}

/**
 * Create a new Video Engine instance
 */
export function createVideoEngine(config: VideoEngineConfig): VideoEngine {
    return new VideoEngine(config);
}

// Default export
export default VideoEngine;

// Re-export types
export * from './types/video-plan';
