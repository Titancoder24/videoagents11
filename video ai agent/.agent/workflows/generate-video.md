---
description: Generate a SaaS explainer video from screenshots using AI
---

# Generate Video Workflow

This workflow generates a premium SaaS explainer video from screenshots.

## Prerequisites

1. Have 1-6 screenshots in `public/screenshots/` directory
2. Screenshots should be PNG or JPG, ideally 1920x1080

## Steps

### 1. Create sample screenshots (if needed)

If you don't have screenshots, run:

// turbo
```bash
npm run create-samples
```

### 2. Test the AI Agent

Verify the AI agent is working:

// turbo
```bash
npm run test-agent
```

This will generate a Video Plan from mock screenshot descriptions.

### 3. Generate a Video Plan

Generate just the plan without rendering:

```bash
npm run plan ./public/screenshots
```

### 4. Generate Full Video

Generate the complete MP4 video:

```bash
npm run generate ./public/screenshots
```

Options:
- `--aspect-ratio 9:16` - For mobile/TikTok
- `--theme linear` - Use Linear theme
- `--draft` - Fast draft render

### 5. Preview in Remotion Studio

For development and tweaking:

// turbo
```bash
npm run studio
```

## Output

Videos are saved to `out/` directory with:
- The MP4 video file
- A JSON file with the Video Plan

## Troubleshooting

**OpenRouter API Error**: Check that the API key is valid in `.env`

**No screenshots found**: Add images to `public/screenshots/`

**Render fails**: Make sure you have ffmpeg installed
