# SaaS Video AI Agent

An **internal AI system** that automatically creates world-class SaaS explainer videos (5–30 seconds) from screenshots.

> This is NOT a tool for end users. It's an internal production engine for a SaaS explainer/video agency.

## 🎬 What It Does

1. Takes 1-6 screenshots of your SaaS product
2. AI (Gemini 3) analyzes them and creates a cinematic Video Plan
3. Remotion renders a premium MP4 video with:
   - Smooth camera motion (zoom/pan)
   - Human-like cursor movements
   - Click interactions with tooltips
   - Premium overlays and typography

## ✨ Quality Standard

Output videos look like they were created by elite SaaS companies:
- **Notion** - Clean, purposeful motion
- **Stripe** - Confident, restrained design  
- **Linear** - Modern, developer-focused
- **Vercel** - Stark, technical beauty

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Add screenshots to public/screenshots/
# (1-6 PNG/JPG images)

# Generate a video
npm run generate ./public/screenshots

# Or view in Remotion Studio
npm run studio
```

## 📁 Project Structure

```
video-ai-agent/
├── src/
│   ├── agent/           # AI Agent (Gemini via OpenRouter)
│   │   ├── index.ts     # Agent implementation
│   │   └── prompts.ts   # Elite motion director prompts
│   ├── components/      # React/Remotion components
│   │   ├── Cursor.tsx       # Human-like cursor
│   │   ├── Tooltip.tsx      # Glassmorphism tooltips
│   │   ├── HeadlineOverlay.tsx
│   │   ├── CameraController.tsx
│   │   └── Scene.tsx
│   ├── remotion/        # Remotion compositions
│   │   ├── Root.tsx
│   │   └── VideoComposition.tsx
│   ├── types/           # TypeScript types
│   │   └── video-plan.ts
│   ├── utils/           # Utilities
│   │   ├── screenshots.ts
│   │   └── renderer.ts
│   ├── index.ts         # Main engine
│   └── cli.ts           # CLI interface
├── public/
│   └── screenshots/     # Input screenshots
├── out/                 # Output videos
└── package.json
```

## 🎯 CLI Commands

```bash
# Generate video
npm run generate <path-to-screenshots> [options]

# Generate plan only (no render)
npm run plan <path-to-screenshots>

# Options
--aspect-ratio, -a   16:9 | 9:16 | 1:1 (default: 16:9)
--theme, -t          midnight | frost | ember | linear | vercel
--output, -o         Output directory
--draft              Fast draft render

# Examples
npm run generate ./screenshots
npm run generate ./screenshots -- --aspect-ratio 9:16 --theme linear
```

## 🎨 Themes

| Theme | Style | Best For |
|-------|-------|----------|
| `midnight` | Deep purple/blue, dark luxury | Premium tools |
| `frost` | Clean white/blue, minimal | Productivity tools |
| `ember` | Warm orange, energetic | Creative tools |
| `linear` | Purple gradient, modern | Dev tools |
| `vercel` | Pure black/white, stark | Technical products |

## 🤖 The AI Agent

The AI agent behaves like an **elite SaaS motion design team**. It:

1. **Chooses a narrative arc** (one of 5 storytelling patterns)
2. **Decides scene order** and pacing
3. **Plans camera motion** (subtle zoom or pan)
4. **Designs cursor paths** for dashboard scenes
5. **Writes tooltip copy** (benefit-focused, concise)

### Narrative Arcs

1. **Outcome → How → Proof** - Start with the result
2. **Problem → Action → Result** - Show the solution
3. **Before → After → Why** - Transformation story
4. **Speed → Simplicity → Control** - Efficiency focus
5. **Visibility → Decision → Confidence** - Insight story

## 📋 Video Plan Schema

The AI outputs a strict JSON structure:

```json
{
  "durationSec": 15,
  "aspectRatio": "16:9",
  "themeId": "midnight",
  "scenes": [
    {
      "kind": "landing",
      "screenshotIndex": 0,
      "durationSec": 4,
      "camera": {
        "type": "zoom",
        "from": 1.0,
        "to": 1.05,
        "anchor": "center"
      },
      "headline": "Ship faster",
      "sub": "Build products users love"
    },
    {
      "kind": "dashboard",
      "screenshotIndex": 1,
      "durationSec": 5,
      "camera": {
        "type": "zoom",
        "from": 1.0,
        "to": 1.03,
        "anchor": "center"
      },
      "actions": [
        {
          "t": 2,
          "type": "click",
          "x": 0.65,
          "y": 0.4,
          "tooltip": {
            "title": "Real-time insights",
            "body": "See your data update instantly"
          }
        }
      ]
    }
  ]
}
```

## 🎥 Remotion Studio

Preview and debug your videos:

```bash
npm run studio
```

This opens the Remotion Studio where you can:
- Preview animations frame-by-frame
- Adjust timing
- Test different props

## 📐 Technical Details

- **FPS**: 60 (cinematic smooth)
- **Resolution**: 1920x1080 (16:9), 1080x1920 (9:16), 1080x1080 (1:1)
- **Zoom range**: 1.00 → 1.08 max
- **Scene duration**: 2.5–6 seconds each
- **Total duration**: 5–30 seconds

## 🔧 Environment Variables

```env
OPENROUTER_API_KEY=your-key-here
```

## 📄 License

MIT - Internal use only.
