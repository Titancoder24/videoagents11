/**
 * Video Plan Types - The strict JSON schema for AI-generated video plans
 * This is the contract between the AI Agent and the Remotion renderer
 */

export type AspectRatio = "16:9" | "9:16" | "1:1";

export type CameraAnchor = "center" | "top" | "bottom" | "left" | "right" | "custom";

export type CameraType = "zoom" | "pan";

export type SceneKind = "landing" | "dashboard";

export type NarrativeArc =
    | "outcome-how-proof"
    | "problem-action-result"
    | "before-after-why"
    | "speed-simplicity-control"
    | "visibility-decision-confidence";

export interface Tooltip {
    /** Max 5 words */
    title: string;
    /** Max 10 words */
    body: string;
}

export interface ClickAction {
    /** Time in seconds from scene start */
    t: number;
    type: "click";
    /** Normalized x position (0-1) */
    x: number;
    /** Normalized y position (0-1) */
    y: number;
    tooltip: Tooltip;
}

export interface CameraMotion {
    type: CameraType;
    /** Starting zoom/pan value */
    from: number;
    /** Ending zoom/pan value */
    to: number;
    anchor: CameraAnchor;
    /** Custom anchor coordinates for 'custom' anchor type */
    customAnchor?: { x: number; y: number };
}

export interface Scene {
    kind: SceneKind;
    /** Index of the screenshot to use (0-based) */
    screenshotIndex: number;
    /** Duration of this scene in seconds */
    durationSec: number;
    camera: CameraMotion;
    /** Max 6 words - only for landing scenes */
    headline?: string | null;
    /** Max 10 words - only for landing scenes */
    sub?: string | null;
    /** Click actions - only for dashboard scenes */
    actions?: ClickAction[];
}

export interface VideoPlan {
    /** Total video duration in seconds (5-30) */
    durationSec: number;
    aspectRatio: AspectRatio;
    /** Theme identifier for styling */
    themeId: string;
    /** 2-6 scenes */
    scenes: Scene[];
    /** Internal: narrative arc used (not shown in video) */
    _narrativeArc?: NarrativeArc;
}

export interface Screenshot {
    index: number;
    width: number;
    height: number;
    /** Base64 encoded image data or file path */
    data: string;
    /** Optional: detected type */
    type?: "landing" | "dashboard" | "unknown";
}

export interface VideoGenerationInput {
    screenshots: Screenshot[];
    /** Optional: force a specific aspect ratio */
    aspectRatio?: AspectRatio;
    /** Optional: force a specific theme */
    themeId?: string;
}

export interface VideoGenerationOutput {
    plan: VideoPlan;
    outputPath: string;
    durationMs: number;
    metadata: {
        generatedAt: string;
        model: string;
        renderTimeMs: number;
    };
}

// Theme definitions for premium SaaS look
export interface Theme {
    id: string;
    name: string;
    colors: {
        primary: string;
        secondary: string;
        background: string;
        surface: string;
        text: string;
        textMuted: string;
        accent: string;
    };
    fonts: {
        heading: string;
        body: string;
    };
    borderRadius: number;
    shadow: string;
}

export const THEMES: Record<string, Theme> = {
    "midnight": {
        id: "midnight",
        name: "Midnight",
        colors: {
            primary: "#6366f1",
            secondary: "#8b5cf6",
            background: "#0a0a0f",
            surface: "rgba(255, 255, 255, 0.05)",
            text: "#ffffff",
            textMuted: "rgba(255, 255, 255, 0.6)",
            accent: "#22d3ee"
        },
        fonts: {
            heading: "Inter, system-ui, sans-serif",
            body: "Inter, system-ui, sans-serif"
        },
        borderRadius: 16,
        shadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)"
    },
    "frost": {
        id: "frost",
        name: "Frost",
        colors: {
            primary: "#3b82f6",
            secondary: "#06b6d4",
            background: "#f8fafc",
            surface: "rgba(255, 255, 255, 0.8)",
            text: "#0f172a",
            textMuted: "rgba(15, 23, 42, 0.6)",
            accent: "#8b5cf6"
        },
        fonts: {
            heading: "Inter, system-ui, sans-serif",
            body: "Inter, system-ui, sans-serif"
        },
        borderRadius: 14,
        shadow: "0 20px 40px -12px rgba(0, 0, 0, 0.15)"
    },
    "ember": {
        id: "ember",
        name: "Ember",
        colors: {
            primary: "#f97316",
            secondary: "#fb923c",
            background: "#18181b",
            surface: "rgba(255, 255, 255, 0.03)",
            text: "#fafafa",
            textMuted: "rgba(250, 250, 250, 0.5)",
            accent: "#fbbf24"
        },
        fonts: {
            heading: "Inter, system-ui, sans-serif",
            body: "Inter, system-ui, sans-serif"
        },
        borderRadius: 12,
        shadow: "0 25px 50px -12px rgba(249, 115, 22, 0.2)"
    },
    "linear": {
        id: "linear",
        name: "Linear",
        colors: {
            primary: "#5e6ad2",
            secondary: "#9333ea",
            background: "#0d0d12",
            surface: "rgba(255, 255, 255, 0.04)",
            text: "#f5f5f5",
            textMuted: "rgba(245, 245, 245, 0.5)",
            accent: "#00c8ff"
        },
        fonts: {
            heading: "Inter, system-ui, sans-serif",
            body: "Inter, system-ui, sans-serif"
        },
        borderRadius: 10,
        shadow: "0 20px 40px -12px rgba(94, 106, 210, 0.3)"
    },
    "vercel": {
        id: "vercel",
        name: "Vercel",
        colors: {
            primary: "#ffffff",
            secondary: "#888888",
            background: "#000000",
            surface: "rgba(255, 255, 255, 0.06)",
            text: "#ffffff",
            textMuted: "rgba(255, 255, 255, 0.5)",
            accent: "#0070f3"
        },
        fonts: {
            heading: "Inter, system-ui, sans-serif",
            body: "Inter, system-ui, sans-serif"
        },
        borderRadius: 8,
        shadow: "0 16px 32px -8px rgba(0, 0, 0, 0.8)"
    }
};
