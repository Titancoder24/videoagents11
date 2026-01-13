/**
 * AI Agent - The Creative Brain
 * Calls Gemini 3 via OpenRouter to generate Video Plans from screenshots
 */

import {
    VideoPlan,
    Screenshot,
    VideoGenerationInput,
    NarrativeArc
} from '../types/video-plan';
import {
    SYSTEM_PROMPT,
    SCREENSHOT_ANALYSIS_PROMPT,
    VARIATION_PROMPT
} from './prompts';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL = 'google/gemini-3-pro-preview';

// Track previously used narrative arcs to ensure uniqueness
const usedNarrativeArcs: NarrativeArc[] = [];

export interface AgentConfig {
    apiKey: string;
    enableReasoning?: boolean;
}

export class VideoAgent {
    private apiKey: string;
    private enableReasoning: boolean;

    constructor(config: AgentConfig) {
        this.apiKey = config.apiKey;
        this.enableReasoning = config.enableReasoning ?? true;
    }

    /**
     * Generate a Video Plan from screenshots
     */
    async generateVideoPlan(input: VideoGenerationInput): Promise<VideoPlan> {
        const { screenshots } = input;

        if (screenshots.length === 0 || screenshots.length > 6) {
            throw new Error('Must provide 1-6 screenshots');
        }

        console.log(`🎬 AI Agent analyzing ${screenshots.length} screenshot(s)...`);

        // Build the message content with screenshots
        const userContent = this.buildUserContent(screenshots);

        // First API call with reasoning enabled
        const response = await this.callOpenRouter([
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userContent }
        ]);

        // Extract and parse the video plan
        const plan = this.parseVideoPlan(response);

        // Validate the plan
        this.validatePlan(plan, screenshots.length);

        // Track the narrative arc for uniqueness
        if (plan._narrativeArc) {
            usedNarrativeArcs.push(plan._narrativeArc);
        }

        console.log('✅ Video Plan generated successfully');
        console.log(`   Duration: ${plan.durationSec}s`);
        console.log(`   Scenes: ${plan.scenes.length}`);
        console.log(`   Theme: ${plan.themeId}`);

        return plan;
    }

    /**
     * Build user message content with embedded screenshots
     */
    private buildUserContent(screenshots: Screenshot[]): any[] {
        const content: any[] = [];

        // Add analysis prompt
        content.push({
            type: 'text',
            text: SCREENSHOT_ANALYSIS_PROMPT(screenshots.length)
        });

        // Add variation prompt if we have previous arcs
        if (usedNarrativeArcs.length > 0) {
            content.push({
                type: 'text',
                text: VARIATION_PROMPT(usedNarrativeArcs)
            });
        }

        // Add each screenshot with metadata
        screenshots.forEach((screenshot, index) => {
            content.push({
                type: 'text',
                text: `\n--- Screenshot ${index + 1} ---\nDimensions: ${screenshot.width}x${screenshot.height}\nType: ${screenshot.type || 'unknown'}\n`
            });

            // Add the image
            if (screenshot.data.startsWith('data:')) {
                // Already a data URL
                content.push({
                    type: 'image_url',
                    image_url: { url: screenshot.data }
                });
            } else if (screenshot.data.startsWith('/') || screenshot.data.startsWith('http')) {
                // File path or URL - for file paths, we'd need to read and encode
                content.push({
                    type: 'image_url',
                    image_url: { url: screenshot.data }
                });
            } else {
                // Assume base64 - wrap in data URL
                const mimeType = 'image/png';
                content.push({
                    type: 'image_url',
                    image_url: { url: `data:${mimeType};base64,${screenshot.data}` }
                });
            }
        });

        return content;
    }

    /**
     * Call OpenRouter API with Gemini 3
     */
    private async callOpenRouter(messages: any[]): Promise<string> {
        const requestBody: any = {
            model: MODEL,
            messages,
        };

        // Enable reasoning for better creative decisions
        if (this.enableReasoning) {
            requestBody.reasoning = { enabled: true };
        }

        console.log('📡 Calling OpenRouter API...');

        const response = await fetch(OPENROUTER_API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.apiKey}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://video-agent.internal',
                'X-Title': 'SaaS Video Agent'
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`OpenRouter API error: ${response.status} - ${errorText}`);
        }

        const result = await response.json();

        if (!result.choices || result.choices.length === 0) {
            throw new Error('No response from AI model');
        }

        const message = result.choices[0].message;

        // Log reasoning if available
        if (message.reasoning_details) {
            console.log('🧠 AI Reasoning completed');
        }

        return message.content;
    }

    /**
     * Parse the JSON video plan from AI response
     */
    private parseVideoPlan(response: string): VideoPlan {
        // Clean the response - remove any markdown code blocks if present
        let jsonStr = response.trim();

        // Remove markdown code block wrapper if present
        if (jsonStr.startsWith('```json')) {
            jsonStr = jsonStr.slice(7);
        } else if (jsonStr.startsWith('```')) {
            jsonStr = jsonStr.slice(3);
        }
        if (jsonStr.endsWith('```')) {
            jsonStr = jsonStr.slice(0, -3);
        }
        jsonStr = jsonStr.trim();

        try {
            const plan = JSON.parse(jsonStr) as VideoPlan;
            return plan;
        } catch (error) {
            console.error('Failed to parse Video Plan JSON:');
            console.error(response);
            throw new Error(`Invalid JSON from AI: ${error}`);
        }
    }

    /**
     * Validate the video plan against our rules
     */
    private validatePlan(plan: VideoPlan, screenshotCount: number): void {
        // Duration check
        if (plan.durationSec < 5 || plan.durationSec > 30) {
            throw new Error(`Invalid duration: ${plan.durationSec}s (must be 5-30)`);
        }

        // Scene count check
        if (plan.scenes.length < 2 || plan.scenes.length > 6) {
            throw new Error(`Invalid scene count: ${plan.scenes.length} (must be 2-6)`);
        }

        // Validate each scene
        plan.scenes.forEach((scene, index) => {
            // Screenshot index check
            if (scene.screenshotIndex < 0 || scene.screenshotIndex >= screenshotCount) {
                throw new Error(`Scene ${index}: Invalid screenshot index ${scene.screenshotIndex}`);
            }

            // Duration check
            if (scene.durationSec < 2.5 || scene.durationSec > 6) {
                throw new Error(`Scene ${index}: Invalid duration ${scene.durationSec}s (must be 2.5-6)`);
            }

            // Camera validation
            if (!scene.camera || !['zoom', 'pan'].includes(scene.camera.type)) {
                throw new Error(`Scene ${index}: Invalid camera type`);
            }

            // Zoom range check
            if (scene.camera.type === 'zoom') {
                if (scene.camera.to > 1.08) {
                    console.warn(`Scene ${index}: Zoom ${scene.camera.to} exceeds recommended 1.08, clamping`);
                    scene.camera.to = 1.08;
                }
            }

            // Dashboard scene action validation
            if (scene.kind === 'dashboard' && scene.actions) {
                if (scene.actions.length > 2) {
                    console.warn(`Scene ${index}: More than 2 clicks, truncating`);
                    scene.actions = scene.actions.slice(0, 2);
                }

                scene.actions.forEach((action, actionIndex) => {
                    if (action.x < 0 || action.x > 1 || action.y < 0 || action.y > 1) {
                        throw new Error(`Scene ${index}, Action ${actionIndex}: Invalid position (${action.x}, ${action.y})`);
                    }
                });
            }
        });

        // Sum of scene durations should approximately equal total duration
        const sumDuration = plan.scenes.reduce((sum, s) => sum + s.durationSec, 0);
        if (Math.abs(sumDuration - plan.durationSec) > 1) {
            console.warn(`Duration mismatch: total ${plan.durationSec}s, sum ${sumDuration}s - adjusting`);
            plan.durationSec = sumDuration;
        }
    }
}

/**
 * Create a new Video Agent instance
 */
export function createVideoAgent(apiKey: string): VideoAgent {
    return new VideoAgent({ apiKey, enableReasoning: true });
}

export default VideoAgent;
