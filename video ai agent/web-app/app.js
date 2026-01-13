/**
 * FlowMotion AI - Chat-based Video Agent
 * Powered by Gemini 3 Pro via OpenRouter
 */

// Configuration
const CONFIG = {
    apiKey: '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',
    model: 'google/gemini-3-pro-preview',
    apiUrl: 'https://openrouter.ai/api/v1/chat/completions'
};

// State
const state = {
    screenshots: [],
    videoPlan: null,
    selectedTheme: 'midnight',
    selectedCursor: 'default',
    aspectRatio: '16:9',
    duration: 15,
    typography: 'inter',
    conversationHistory: []
};

// DOM Elements
const elements = {
    messages: document.getElementById('messages'),
    uploadZone: document.getElementById('uploadZone'),
    fileInput: document.getElementById('fileInput'),
    screenshotsPreview: document.getElementById('screenshotsPreview'),
    chatInput: document.getElementById('chatInput'),
    sendBtn: document.getElementById('sendBtn'),
    attachBtn: document.getElementById('attachBtn'),
    videoCanvas: document.getElementById('videoCanvas'),
    exportBtn: document.getElementById('exportBtn'),
    loadingOverlay: document.getElementById('loadingOverlay'),
    loadingText: document.getElementById('loadingText'),
    settingsBtn: document.getElementById('settingsBtn'),
    settingsModal: document.getElementById('settingsModal'),
    closeSettings: document.getElementById('closeSettings'),
    apiKeyInput: document.getElementById('apiKeyInput'),
    aspectRatio: document.getElementById('aspectRatio'),
    duration: document.getElementById('duration'),
    typography: document.getElementById('typography'),
    cursorOptions: document.getElementById('cursorOptions'),
    themeOptions: document.getElementById('themeOptions')
};

// =========================================
//  Initialization
// =========================================

function init() {
    setupEventListeners();
    loadSettings();
    autoResizeTextarea();
}

function setupEventListeners() {
    // Upload zone
    elements.uploadZone.addEventListener('click', () => elements.fileInput.click());
    elements.uploadZone.addEventListener('dragover', handleDragOver);
    elements.uploadZone.addEventListener('dragleave', handleDragLeave);
    elements.uploadZone.addEventListener('drop', handleDrop);
    elements.fileInput.addEventListener('change', handleFileSelect);
    elements.attachBtn.addEventListener('click', () => elements.fileInput.click());

    // Chat
    elements.sendBtn.addEventListener('click', handleSend);
    elements.chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    });
    elements.chatInput.addEventListener('input', autoResizeTextarea);

    // Settings
    elements.settingsBtn.addEventListener('click', () => elements.settingsModal.classList.add('open'));
    elements.closeSettings.addEventListener('click', () => elements.settingsModal.classList.remove('open'));
    elements.settingsModal.querySelector('.modal-backdrop').addEventListener('click', () => {
        elements.settingsModal.classList.remove('open');
    });
    elements.apiKeyInput.addEventListener('change', saveSettings);

    // Preview controls
    elements.aspectRatio.addEventListener('change', (e) => {
        state.aspectRatio = e.target.value;
        updateVideoCanvasAspect();
    });
    elements.duration.addEventListener('change', (e) => {
        state.duration = parseInt(e.target.value);
    });

    // Cursor options
    elements.cursorOptions.querySelectorAll('.cursor-option').forEach(btn => {
        btn.addEventListener('click', () => {
            elements.cursorOptions.querySelectorAll('.cursor-option').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.selectedCursor = btn.dataset.cursor;
        });
    });

    // Theme options
    elements.themeOptions.querySelectorAll('.theme-option').forEach(btn => {
        btn.addEventListener('click', () => {
            elements.themeOptions.querySelectorAll('.theme-option').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.selectedTheme = btn.dataset.theme;
        });
    });

    // Typography
    if (elements.typography) {
        elements.typography.addEventListener('change', (e) => {
            state.typography = e.target.value;
            updateTypography();
        });
    }

    // Export
    elements.exportBtn.addEventListener('click', handleExport);
}

function loadSettings() {
    const savedKey = localStorage.getItem('flowmotion_api_key');
    if (savedKey) {
        CONFIG.apiKey = savedKey;
        elements.apiKeyInput.value = savedKey;
    }
}

function saveSettings() {
    const key = elements.apiKeyInput.value.trim();
    if (key) {
        CONFIG.apiKey = key;
        localStorage.setItem('flowmotion_api_key', key);
    }
}

function autoResizeTextarea() {
    elements.chatInput.style.height = 'auto';
    elements.chatInput.style.height = Math.min(elements.chatInput.scrollHeight, 120) + 'px';
}

function updateVideoCanvasAspect() {
    const canvas = elements.videoCanvas;
    switch (state.aspectRatio) {
        case '9:16':
            canvas.style.aspectRatio = '9/16';
            break;
        case '1:1':
            canvas.style.aspectRatio = '1/1';
            break;
        default:
            canvas.style.aspectRatio = '16/9';
    }
}

function updateTypography() {
    const fontMap = {
        'inter': "'Inter', sans-serif",
        'outfit': "'Outfit', sans-serif",
        'poppins': "'Poppins', sans-serif",
        'space-grotesk': "'Space Grotesk', sans-serif",
        'dm-sans': "'DM Sans', sans-serif",
        'playfair': "'Playfair Display', serif"
    };

    const font = fontMap[state.typography] || fontMap['inter'];
    const player = document.getElementById('videoPlayer');
    if (player) {
        player.style.fontFamily = font;
    }
}

// =========================================
//  File Handling
// =========================================

function handleDragOver(e) {
    e.preventDefault();
    elements.uploadZone.classList.add('drag-over');
}

function handleDragLeave(e) {
    e.preventDefault();
    elements.uploadZone.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    elements.uploadZone.classList.remove('drag-over');
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    addScreenshots(files);
}

function handleFileSelect(e) {
    const files = Array.from(e.target.files);
    addScreenshots(files);
    e.target.value = '';
}

async function addScreenshots(files) {
    for (const file of files) {
        if (state.screenshots.length >= 10) {
            addMessage('ai', "You've reached the maximum of 10 screenshots. Remove some to add more.");
            break;
        }

        const reader = new FileReader();
        reader.onload = async (e) => {
            const dataUrl = e.target.result;

            // Get image dimensions
            const img = new Image();
            img.onload = () => {
                const screenshot = {
                    id: Date.now() + Math.random(),
                    name: file.name,
                    dataUrl,
                    width: img.width,
                    height: img.height
                };
                state.screenshots.push(screenshot);
                renderScreenshots();
                updateUploadZone();
            };
            img.src = dataUrl;
        };
        reader.readAsDataURL(file);
    }
}

function removeScreenshot(id) {
    state.screenshots = state.screenshots.filter(s => s.id !== id);
    renderScreenshots();
    updateUploadZone();
}

function renderScreenshots() {
    const screenshotsHTML = state.screenshots.map((s, i) => `
    <div class="screenshot-item" data-id="${s.id}">
      <img src="${s.dataUrl}" alt="${s.name}">
      <span class="screenshot-number">${i + 1}</span>
      <button class="remove-btn" onclick="removeScreenshot('${s.id}')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>
  `).join('');

    // Add "Add More" button if less than 10 screenshots
    const addMoreHTML = state.screenshots.length < 10 ? `
    <div class="screenshot-add-more" onclick="elements.fileInput.click()">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="12" y1="5" x2="12" y2="19"></line>
        <line x1="5" y1="12" x2="19" y2="12"></line>
      </svg>
      <span>Add</span>
    </div>
  ` : '';

    elements.screenshotsPreview.innerHTML = screenshotsHTML + addMoreHTML;
}

function updateUploadZone() {
    if (state.screenshots.length > 0) {
        // Show compact upload zone for adding more
        elements.uploadZone.classList.add('compact');
        elements.uploadZone.querySelector('.upload-title').textContent = 'Add more screenshots';
        elements.uploadZone.querySelector('.upload-subtitle').textContent = `${state.screenshots.length}/10 images • Click or drop to add more`;
    } else {
        // Show full upload zone
        elements.uploadZone.classList.remove('compact');
        elements.uploadZone.querySelector('.upload-title').textContent = 'Drop screenshots here';
        elements.uploadZone.querySelector('.upload-subtitle').textContent = 'or click to browse • 1-10 images • PNG, JPG, WebP';
    }
}

// =========================================
//  Chat & AI
// =========================================

function addMessage(role, content, isHTML = false) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;

    if (role === 'ai') {
        messageDiv.innerHTML = `
      <div class="message-avatar">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
          <polyline points="2 17 12 22 22 17"></polyline>
          <polyline points="2 12 12 17 22 12"></polyline>
        </svg>
      </div>
      <div class="message-content">
        <div class="message-header">
          <span class="message-name">FlowMotion Agent</span>
          <span class="message-badge">AI Director</span>
        </div>
        <div class="message-text">
          ${isHTML ? content : `<p>${content}</p>`}
        </div>
      </div>
    `;
    } else {
        messageDiv.innerHTML = `
      <div class="message-avatar">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
          <circle cx="12" cy="7" r="4"></circle>
        </svg>
      </div>
      <div class="message-content">
        <div class="message-text">
          <p>${content}</p>
        </div>
      </div>
    `;
    }

    elements.messages.appendChild(messageDiv);
    elements.messages.scrollTop = elements.messages.scrollHeight;
}

async function handleSend() {
    const message = elements.chatInput.value.trim();

    if (!message && state.screenshots.length === 0) {
        return;
    }

    // Add user message
    if (message) {
        addMessage('user', message);
        elements.chatInput.value = '';
        autoResizeTextarea();
    }

    // Check if we have screenshots
    if (state.screenshots.length === 0) {
        addMessage('ai', "I need some screenshots to work with! Drop 1-10 screenshots of your product above, and I'll analyze them to create a cinematic video.");
        return;
    }

    // Generate video
    await generateVideo(message);
}

async function generateVideo(userMessage = '') {
    showLoading('Analyzing your screenshots with AI vision...');

    try {
        // Call AI to generate video plan
        const plan = await callAI(userMessage);
        state.videoPlan = plan;

        // Show the plan in chat
        showVideoPlanMessage(plan);

        // Render preview
        renderVideoPreview(plan);

        // Enable export
        elements.exportBtn.disabled = false;

    } catch (error) {
        console.error('Error:', error);
        addMessage('ai', `Oops! Something went wrong: ${error.message}. Check your API key in settings and try again.`);
    }

    hideLoading();
}

async function callAI(userMessage) {
    const systemPrompt = getSystemPrompt();
    const userContent = buildUserContent(userMessage);

    setLoadingText('AI is crafting your video plan...');

    const response = await fetch(CONFIG.apiUrl, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${CONFIG.apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': window.location.origin,
            'X-Title': 'FlowMotion AI'
        },
        body: JSON.stringify({
            model: CONFIG.model,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userContent }
            ],
            reasoning: { enabled: true }
        })
    });

    if (!response.ok) {
        const error = await response.text();
        throw new Error(`API Error: ${response.status} - ${error}`);
    }

    const result = await response.json();
    const content = result.choices[0].message.content;

    console.log('AI Response:', content);

    // Try multiple methods to extract JSON
    let jsonStr = content.trim();

    // Method 1: Remove markdown code blocks
    if (jsonStr.includes('```json')) {
        const start = jsonStr.indexOf('```json') + 7;
        const end = jsonStr.indexOf('```', start);
        if (end > start) {
            jsonStr = jsonStr.substring(start, end).trim();
        }
    } else if (jsonStr.includes('```')) {
        const start = jsonStr.indexOf('```') + 3;
        const end = jsonStr.indexOf('```', start);
        if (end > start) {
            jsonStr = jsonStr.substring(start, end).trim();
        }
    }

    // Method 2: Find JSON object with regex
    if (!jsonStr.startsWith('{')) {
        const jsonMatch = content.match(/\{[\s\S]*"scenes"[\s\S]*\}/);
        if (jsonMatch) {
            jsonStr = jsonMatch[0];
        }
    }

    // Method 3: Find first { and last }
    if (!jsonStr.startsWith('{')) {
        const firstBrace = content.indexOf('{');
        const lastBrace = content.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace > firstBrace) {
            jsonStr = content.substring(firstBrace, lastBrace + 1);
        }
    }

    try {
        return JSON.parse(jsonStr.trim());
    } catch (e) {
        console.error('Failed to parse JSON:', jsonStr);
        throw new Error('AI response was not valid JSON. Please try again.');
    }
}

function getSystemPrompt() {
    // Generate unique identifiers for this generation
    const seed = Date.now();
    const uniqueId = Math.random().toString(36).substring(2, 8).toUpperCase();

    // Randomly select creative director personality
    const directors = [
        { name: 'Nova', style: 'bold-futuristic', traits: 'Uses neon glows, scan lines, tech-forward animations. Loves counters, badges, and data visualizations.' },
        { name: 'Aria', style: 'elegant-minimal', traits: 'Uses subtle reveals, glass effects, graceful typography. Prefers underlines, fades, and soft gradients.' },
        { name: 'Blaze', style: 'energetic-dynamic', traits: 'Uses bursts, sparkles, fast reveals. Loves confetti, rays, and high-contrast callouts.' },
        { name: 'Zen', style: 'calm-sophisticated', traits: 'Uses breathing animations, slow morphs, parallax. Prefers minimal text and organic shapes.' },
        { name: 'Pixel', style: 'playful-modern', traits: 'Uses bouncy animations, colorful gradients, wave effects. Loves floating badges and creative callouts.' },
        { name: 'Storm', style: 'dramatic-cinematic', traits: 'Uses spotlight effects, dramatic zooms, intense neon. Loves scan lines and high-intensity reveals.' }
    ];

    const director = directors[seed % directors.length];

    // Randomly select narrative approach
    const narratives = [
        'Problem → Solution → Benefit',
        'Before → After → Impact',
        'Feature → Advantage → Value',
        'Question → Answer → Proof',
        'Pain → Relief → Transformation'
    ];
    const narrative = narratives[(seed + 3) % narratives.length];

    return `You are ${director.name}, an elite Creative Director at FlowMotion Studios.

🎬 SESSION ID: ${uniqueId} | SEED: ${seed}
🎨 YOUR STYLE: ${director.style}
📖 NARRATIVE: ${narrative}

YOUR PERSONALITY: ${director.traits}

CRITICAL RULES:
1. Output ONLY valid JSON - no text before or after
2. You MUST actually LOOK at each screenshot and describe what you SEE
3. NEVER copy example text - create ORIGINAL content based on the actual images
4. Every headline, tooltip, and callout must reference REAL elements in the screenshots
5. EXTRACT COLORS from the UI and use them for motion graphics!

## YOUR PROCESS

STEP 1 - ANALYZE EACH SCREENSHOT:
For each image, identify:
- What product/app is this? (read the actual text!)
- What UI elements are visible? (buttons, charts, cards, etc.)
- What is the main headline or title text?
- What features are shown?
- What would a user click on?
- **PRIMARY COLOR**: What is the main brand/accent color? (hex code)
- **BACKGROUND COLOR**: Is it dark theme or light theme?
- **SECONDARY COLORS**: Any other prominent colors?

STEP 2 - CREATE STORY ARC:
Using "${narrative}" structure, plan how the screenshots tell a story.

STEP 3 - DESIGN MOTION GRAPHICS:
Based on YOUR style (${director.style}), create unique animations that:
- Use COLORS extracted from the actual UI (not default purple!)
- Point to ACTUAL UI elements you see
- Use text that describes REAL features visible in the image
- Place highlights on REAL buttons, cards, or data
- Use FULL-SCREEN SCAN effects at start of each scene
- Make zoom very dramatic - cursor should feel like it's diving into the UI

Typography: ${state.typography}

## MOTION GRAPHICS TOOLKIT

Core Effects:
- callout: Arrow pointing to UI element (direction: up/down/left/right, style: arrow/bracket/neon/laser, text: label)
- highlight: Animated box (style: pulse/glow/outline/scan, shape: rectangle/circle/pill, width/height: 0.05-0.2)
- text: Kinetic typography (animation: typewriter/fade/slide/bounce/glitch/wave, content: YOUR original text)
- line: Reveal animation (style: underline/connector/path/trace/circuit)
- sparkle: Particles (style: burst/glow/confetti/stars/magic)

Advanced Effects:
- gradient: Color wipe (style: radial/horizontal/vertical/sweep, colors: [hex, hex])
- glass: Frosted overlay (style: blur/frost/prism)
- neon: Glowing effect (color: hex, intensity: low/medium/high)
- rays: Light streaks (style: radial/directional/spotlight, intensity: 0.3-1.0)
- scan: Scanning line (direction: horizontal/vertical, style: line/gradient/glow)
- badge: Floating label (text: short label you create, style: pill/corner/floating)
- counter: Animated number (from: 0, to: number you choose, prefix/suffix: optional)

## OUTPUT FORMAT

{
  "sessionId": "${uniqueId}",
  "director": "${director.name}",
  "durationSec": ${state.duration},
  "aspectRatio": "${state.aspectRatio}",
  "themeId": "${state.selectedTheme}",
  "cursorStyle": "${state.selectedCursor}",
  "extractedColors": {
    "primary": "#HEX from UI",
    "secondary": "#HEX from UI", 
    "background": "#HEX from UI",
    "accent": "#HEX from UI"
  },
  "imageAnalysis": [
    {"index": 0, "type": "landing/dashboard", "mainText": "ACTUAL text you read", "keyElements": ["real element 1", "real element 2"], "colors": ["#hex1", "#hex2"]}
  ],
  "narrative": "YOUR unique story for THIS specific product",
  "scenes": [
    {
      "kind": "landing",
      "screenshotIndex": 0,
      "durationSec": 4-8,
      "camera": {"type": "zoom", "from": 1.0, "to": 1.04-1.08, "anchor": "center/top/bottom"},
      "headline": "REAL headline from the screenshot",
      "sub": "REAL subtext describing real features",
      "actions": [],
      "motionGraphics": [
        // USE extracted colors! Start with FULL-SCREEN SCAN
        {"type": "scan", "t": 0, "duration": 1.5, "x": 0.5, "y": 0.5, "config": {"direction": "horizontal", "style": "glow"}},
        // Then 4-7 more effects using EXTRACTED COLORS
      ]
    },
    {
      "kind": "dashboard",
      "screenshotIndex": 1,
      "durationSec": 5-10,
      "camera": {"type": "zoom", "from": 1.0, "to": 1.03-1.06, "anchor": "top/center"},
      "headline": null,
      "sub": null,
      "actions": [
        // Click on REAL buttons/elements you see - describe what they actually do
        {"time": 1-3, "type": "click", "x": 0.1-0.9, "y": 0.1-0.9, "tooltip": {"title": "REAL feature name", "body": "REAL benefit"}}
      ],
      "motionGraphics": [
        // 5-8 effects targeting REAL UI elements
      ]
    }
  ]
}

## STRICT REQUIREMENTS

1. imageAnalysis MUST contain what you ACTUALLY see in each image
2. All headlines/tooltips must be ORIGINAL - never use generic placeholders
3. Click positions (x, y) must target REAL UI elements visible in screenshots
4. Motion graphic positions must align with ACTUAL content in images
5. Use ${director.style} aesthetic consistently
6. Create a cohesive ${narrative} story arc
7. VARY timing - don't use the same timings (0.5, 1.0, 1.5...)
8. VARY positions - spread effects across the whole image
9. Use at least 5 DIFFERENT motion graphic types per video

Remember: You are ${director.name}. This is session ${uniqueId}. Make this video UNLIKE any other!`;
}

function buildUserContent(userMessage) {
    const content = [];

    // Add user's custom request
    if (userMessage) {
        content.push({
            type: 'text',
            text: `User request: ${userMessage}\n\n`
        });
    }

    // Add strong analysis instructions
    content.push({
        type: 'text',
        text: `🎬 VIDEO CREATION TASK

You have ${state.screenshots.length} screenshot(s) to analyze. Duration: ${state.duration} seconds.

CRITICAL: For each screenshot, you MUST:
1. READ the actual text/headlines visible in the image
2. IDENTIFY specific UI elements (buttons, cards, charts, forms)
3. UNDERSTAND what this product actually does
4. CREATE original content based on what you SEE

DO NOT use generic placeholders like "Feature Name" or "Your headline" - use REAL text from the images!

Screenshots to analyze:`
    });

    // Add screenshots with analysis prompts
    state.screenshots.forEach((screenshot, index) => {
        content.push({
            type: 'text',
            text: `\n\n📸 SCREENSHOT ${index + 1} of ${state.screenshots.length} (${screenshot.width}x${screenshot.height})
Look at this image and identify:
- Main headline/title text
- Key UI elements and their positions
- What features are shown
- What a user would click on`
        });
        content.push({
            type: 'image_url',
            image_url: { url: screenshot.dataUrl }
        });
    });

    content.push({
        type: 'text',
        text: `\n\n---
NOW CREATE THE VIDEO:
1. First, describe what you saw in the imageAnalysis field
2. Then create scenes with ORIGINAL headlines based on the actual product
3. Place motion graphics on REAL UI elements you identified
4. Create click actions on ACTUAL buttons/features visible in the screenshots

Output ONLY the JSON video plan. No other text.`
    });

    return content;
}

function showVideoPlanMessage(plan) {
    const sceneSummary = plan.scenes.map((s, i) => {
        const type = s.kind === 'landing' ? '🏠 Landing' : '📊 Dashboard';
        const duration = s.durationSec + 's';
        const headline = s.headline || (s.actions?.length + ' clicks');
        return `${i + 1}. ${type} (${duration}) - ${headline}`;
    }).join('<br>');

    // Show image analysis if available
    const analysisHTML = plan.imageAnalysis ? `
      <div style="background: rgba(139,92,246,0.1); border-radius: 8px; padding: 12px; margin-top: 12px; font-size: 12px;">
        <strong>🔍 Image Analysis:</strong><br>
        ${plan.imageAnalysis.map(a => `Screenshot ${a.index + 1}: ${a.mainText || 'Analyzed'}`).join('<br>')}
      </div>
    ` : '';

    const html = `
    <p>🎬 <strong>Video plan ready!</strong></p>
    ${plan.director ? `<p style="color: rgba(139,92,246,0.9); font-size: 13px;">Directed by <strong>${plan.director}</strong> ${plan.sessionId ? `• Session ${plan.sessionId}` : ''}</p>` : ''}
    <p>${plan.narrative || 'Created a cinematic story from your screenshots.'}</p>
    ${analysisHTML}
    <div style="background: rgba(99,102,241,0.1); border-radius: 8px; padding: 12px; margin-top: 12px; font-size: 13px;">
      <strong>Scenes:</strong><br>
      ${sceneSummary}
    </div>
    <p style="margin-top: 12px; color: rgba(255,255,255,0.5); font-size: 13px;">
      Preview is rendering on the right. Click <strong>Export MP4</strong> when you're happy!
    </p>
  `;

    addMessage('ai', html, true);
}

// =========================================
//  Video Player
// =========================================

// Video player state
const player = {
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    animationFrame: null,
    startTimestamp: null,
    currentSceneIndex: 0
};

function renderVideoPreview(plan) {
    const canvas = elements.videoCanvas;
    player.duration = plan.durationSec * 1000; // Convert to ms
    player.currentTime = 0;
    player.isPlaying = false;

    // Clear canvas
    canvas.innerHTML = '';

    // Create player structure
    canvas.innerHTML = `
        <div class="video-player" id="videoPlayer">
            <div class="video-stage" id="videoStage">
                <div class="scene-container" id="sceneContainer"></div>
                <div class="cursor-layer" id="cursorLayer"></div>
                <div class="overlay-layer" id="overlayLayer"></div>
            </div>
            <div class="video-controls">
                <button class="play-btn" id="playBtn">
                    <svg class="play-icon" viewBox="0 0 24 24" fill="currentColor">
                        <polygon points="5 3 19 12 5 21 5 3"></polygon>
                    </svg>
                    <svg class="pause-icon" viewBox="0 0 24 24" fill="currentColor" style="display:none">
                        <rect x="6" y="4" width="4" height="16"></rect>
                        <rect x="14" y="4" width="4" height="16"></rect>
                    </svg>
                </button>
                <div class="timeline-container">
                    <div class="timeline-bar" id="timelineBar">
                        <div class="timeline-progress" id="timelineProgress"></div>
                        <div class="timeline-handle" id="timelineHandle"></div>
                    </div>
                    <div class="time-display">
                        <span id="currentTimeDisplay">0:00</span>
                        <span>/</span>
                        <span id="totalTimeDisplay">${formatTime(player.duration)}</span>
                    </div>
                </div>
                <button class="restart-btn" id="restartBtn" title="Restart">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="1 4 1 10 7 10"></polyline>
                        <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path>
                    </svg>
                </button>
            </div>
        </div>
    `;

    // Add player styles
    addPlayerStyles();

    // Setup event listeners
    document.getElementById('playBtn').addEventListener('click', togglePlay);
    document.getElementById('restartBtn').addEventListener('click', restartVideo);
    document.getElementById('timelineBar').addEventListener('click', seekTo);

    // Render initial frame
    renderFrame(plan, 0);
}

function addPlayerStyles() {
    if (document.getElementById('playerStyles')) return;

    const styles = document.createElement('style');
    styles.id = 'playerStyles';
    styles.textContent = `
        .video-player {
            width: 100%;
            height: 100%;
            display: flex;
            flex-direction: column;
            background: #000;
            border-radius: 16px;
            overflow: hidden;
            position: relative;
        }
        
        /* Cinematic Vignette */
        .video-player::before {
            content: '';
            position: absolute;
            inset: 0;
            background: radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,0.5) 100%);
            pointer-events: none;
            z-index: 40;
        }
        
        /* Film Grain Effect */
        .video-player::after {
            content: '';
            position: absolute;
            inset: 0;
            background: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
            opacity: 0.04;
            pointer-events: none;
            z-index: 41;
            mix-blend-mode: overlay;
            animation: grain 0.5s steps(10) infinite;
        }
        
        @keyframes grain {
            0%, 100% { transform: translate(0, 0); }
            10% { transform: translate(-2%, -2%); }
            20% { transform: translate(2%, 2%); }
            30% { transform: translate(-1%, 1%); }
            40% { transform: translate(1%, -1%); }
            50% { transform: translate(-2%, 2%); }
            60% { transform: translate(2%, -2%); }
            70% { transform: translate(-1%, -1%); }
            80% { transform: translate(1%, 1%); }
            90% { transform: translate(0, -2%); }
        }
        
        .video-stage {
            flex: 1;
            position: relative;
            overflow: hidden;
            background: linear-gradient(180deg, #0a0a12 0%, #000 100%);
        }
        
        /* Ambient Glow Effect */
        .video-stage::before {
            content: '';
            position: absolute;
            top: -50%;
            left: -50%;
            width: 200%;
            height: 200%;
            background: radial-gradient(ellipse at 30% 30%, rgba(99, 102, 241, 0.1) 0%, transparent 50%),
                        radial-gradient(ellipse at 70% 70%, rgba(139, 92, 246, 0.08) 0%, transparent 50%);
            animation: ambientGlow 8s ease-in-out infinite;
            pointer-events: none;
            z-index: 1;
        }
        
        @keyframes ambientGlow {
            0%, 100% { transform: translate(0, 0) rotate(0deg); }
            50% { transform: translate(2%, 2%) rotate(5deg); }
        }
        
        .scene-container {
            position: absolute;
            inset: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 5;
        }
        
        .scene-container img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            transition: transform 0.05s linear;
            filter: contrast(1.02) saturate(1.05);
        }
        
        .cursor-layer {
            position: absolute;
            inset: 0;
            pointer-events: none;
            z-index: 30;
        }
        
        .overlay-layer {
            position: absolute;
            inset: 0;
            pointer-events: none;
            z-index: 25;
        }
        
        .video-controls {
            display: flex;
            align-items: center;
            gap: 16px;
            padding: 16px 20px;
            background: linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(10, 10, 15, 0.98) 100%);
            border-top: 1px solid rgba(255,255,255,0.08);
            position: relative;
            z-index: 50;
        }
        
        .play-btn, .restart-btn {
            width: 44px;
            height: 44px;
            border-radius: 50%;
            background: linear-gradient(135deg, #6366f1, #8b5cf6);
            border: none;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
            box-shadow: 0 4px 20px rgba(99, 102, 241, 0.4);
        }
        
        .play-btn:hover, .restart-btn:hover {
            transform: scale(1.1);
            box-shadow: 0 6px 30px rgba(99, 102, 241, 0.6);
        }
        
        .play-btn:active, .restart-btn:active {
            transform: scale(0.95);
        }
        
        .play-btn svg, .restart-btn svg {
            width: 20px;
            height: 20px;
        }
        
        .restart-btn {
            background: rgba(255,255,255,0.1);
            box-shadow: none;
        }
        
        .restart-btn:hover {
            background: rgba(255,255,255,0.2);
            box-shadow: 0 4px 20px rgba(255,255,255,0.1);
        }
        
        .timeline-container {
            flex: 1;
            display: flex;
            align-items: center;
            gap: 16px;
        }
        
        .timeline-bar {
            flex: 1;
            height: 8px;
            background: rgba(255,255,255,0.1);
            border-radius: 4px;
            cursor: pointer;
            position: relative;
            overflow: hidden;
        }
        
        .timeline-bar::before {
            content: '';
            position: absolute;
            inset: 0;
            background: linear-gradient(90deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.1) 50%, rgba(255,255,255,0.05) 100%);
            animation: shimmer 2s ease-in-out infinite;
        }
        
        @keyframes shimmer {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
        }
        
        .timeline-progress {
            height: 100%;
            background: linear-gradient(90deg, #6366f1, #8b5cf6, #a855f7);
            background-size: 200% 100%;
            animation: progressGradient 3s ease infinite;
            border-radius: 4px;
            width: 0%;
            transition: width 0.05s linear;
            position: relative;
        }
        
        @keyframes progressGradient {
            0%, 100% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
        }
        
        .timeline-handle {
            position: absolute;
            top: 50%;
            left: 0%;
            transform: translate(-50%, -50%);
            width: 18px;
            height: 18px;
            background: white;
            border-radius: 50%;
            box-shadow: 0 2px 12px rgba(0,0,0,0.3), 0 0 20px rgba(99, 102, 241, 0.3);
            transition: left 0.05s linear, transform 0.2s;
        }
        
        .timeline-bar:hover .timeline-handle {
            transform: translate(-50%, -50%) scale(1.2);
        }
        
        .time-display {
            font-size: 13px;
            color: rgba(255,255,255,0.7);
            font-variant-numeric: tabular-nums;
            min-width: 80px;
            font-weight: 500;
        }
        
        .player-cursor {
            position: absolute;
            pointer-events: none;
            z-index: 100;
            filter: drop-shadow(0 4px 10px rgba(0,0,0,0.4));
        }
        
        .player-headline {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            text-align: center;
            z-index: 20;
            opacity: 0;
            transition: all 0.8s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        
        .player-headline.visible {
            opacity: 1;
        }
        
        .player-headline h1 {
            font-size: 32px;
            font-weight: 700;
            color: white;
            text-shadow: 0 4px 30px rgba(0,0,0,0.8), 0 0 60px rgba(99, 102, 241, 0.3);
            margin-bottom: 12px;
            letter-spacing: -0.02em;
            animation: headlinePulse 4s ease-in-out infinite;
        }
        
        @keyframes headlinePulse {
            0%, 100% { text-shadow: 0 4px 30px rgba(0,0,0,0.8), 0 0 60px rgba(99, 102, 241, 0.3); }
            50% { text-shadow: 0 4px 30px rgba(0,0,0,0.8), 0 0 100px rgba(99, 102, 241, 0.5); }
        }
        
        .player-headline p {
            font-size: 16px;
            color: rgba(255,255,255,0.7);
            text-shadow: 0 2px 20px rgba(0,0,0,0.6);
        }
        
        .player-tooltip {
            position: absolute;
            background: rgba(10, 10, 20, 0.95);
            backdrop-filter: blur(30px);
            border: 1px solid rgba(255,255,255,0.12);
            border-radius: 14px;
            padding: 16px 20px;
            z-index: 100;
            max-width: 220px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.5), 0 0 30px rgba(99, 102, 241, 0.15);
        }
        
        .tooltip-indicator {
            position: absolute;
            left: -6px;
            top: 50%;
            transform: translateY(-50%);
            width: 12px;
            height: 12px;
            background: rgba(99, 102, 241, 0.8);
            border-radius: 50%;
            animation: indicatorPulse 1s ease-in-out infinite;
        }
        
        @keyframes indicatorPulse {
            0%, 100% { box-shadow: 0 0 0 0 rgba(99, 102, 241, 0.4); }
            50% { box-shadow: 0 0 0 8px rgba(99, 102, 241, 0); }
        }
        
        .player-tooltip-title {
            font-size: 15px;
            font-weight: 600;
            color: white;
            margin-bottom: 6px;
        }
        
        .player-tooltip-body {
            font-size: 13px;
            color: rgba(255,255,255,0.65);
            line-height: 1.5;
        }
        
        .click-ripple {
            position: absolute;
            width: 60px;
            height: 60px;
            border-radius: 50%;
            background: radial-gradient(circle, rgba(99, 102, 241, 0.6) 0%, rgba(99, 102, 241, 0) 70%);
            transform: translate(-50%, -50%) scale(0);
            animation: rippleOut 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        
        .click-ripple-inner {
            position: absolute;
            width: 30px;
            height: 30px;
            border-radius: 50%;
            background: rgba(255, 255, 255, 0.3);
            transform: translate(-50%, -50%) scale(0);
            animation: rippleInner 0.5s ease-out forwards;
        }
        
        @keyframes rippleInner {
            0% { transform: translate(-50%, -50%) scale(0); opacity: 1; }
            100% { transform: translate(-50%, -50%) scale(2); opacity: 0; }
        }
        
        @keyframes rippleOut {
            0% { transform: translate(-50%, -50%) scale(0); opacity: 1; }
            100% { transform: translate(-50%, -50%) scale(2.5); opacity: 0; }
        }
        
        /* FLOATING PARTICLES */
        .particles-container {
            position: absolute;
            inset: 0;
            pointer-events: none;
            z-index: 15;
        }
        
        .floating-particle {
            position: absolute;
            border-radius: 50%;
            background: linear-gradient(135deg, rgba(99, 102, 241, 0.8), rgba(139, 92, 246, 0.6));
            box-shadow: 0 0 10px rgba(99, 102, 241, 0.5);
        }
        
        /* FOCUS SPOTLIGHT */
        .focus-spotlight {
            position: absolute;
            inset: 0;
            pointer-events: none;
            z-index: 12;
            transition: background 0.3s ease-out;
        }
        
        /* DYNAMIC VIGNETTE */
        .dynamic-vignette {
            position: absolute;
            inset: 0;
            pointer-events: none;
            z-index: 13;
            transition: background 0.4s ease-out;
        }
        
        /* CINEMATIC LETTERBOX BARS */
        .letterbox-top {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            background: #000;
            z-index: 45;
            transition: height 0.3s ease-out, opacity 0.3s ease-out;
        }
        
        .letterbox-bottom {
            position: absolute;
            bottom: 0;
            left: 0;
            right: 0;
            background: #000;
            z-index: 45;
            transition: height 0.3s ease-out, opacity 0.3s ease-out;
        }
        
        /* AMBIENT GLOW */
        .ambient-glow {
            position: absolute;
            inset: 0;
            pointer-events: none;
            z-index: 11;
            transition: background 0.3s ease-out;
        }
        
        /* CURSOR TRAIL */
        .cursor-trail {
            position: absolute;
            border-radius: 50%;
            background: rgba(99, 102, 241, 0.5);
            transform: translate(-50%, -50%);
            pointer-events: none;
        }
        
        /* CURSOR GLOW RING */
        .cursor-glow-ring {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 50px;
            height: 50px;
            border-radius: 50%;
            background: radial-gradient(circle, rgba(99, 102, 241, 0.2) 0%, transparent 70%);
            animation: glowPulse 2s ease-in-out infinite;
        }
        
        @keyframes glowPulse {
            0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.6; }
            50% { transform: translate(-50%, -50%) scale(1.2); opacity: 0.3; }
        }
        
        /* ENHANCED CURSOR STYLES */
        .cursor-style-default {
            filter: drop-shadow(0 3px 6px rgba(0,0,0,0.4)) drop-shadow(0 0 20px rgba(99, 102, 241, 0.3));
        }
        
        .cursor-style-circle {
            width: 22px;
            height: 22px;
            border-radius: 50%;
            background: linear-gradient(135deg, #6366f1, #8b5cf6);
            box-shadow: 0 0 20px rgba(99, 102, 241, 0.6), 0 0 40px rgba(99, 102, 241, 0.3);
        }
        
        .cursor-style-dot {
            width: 14px;
            height: 14px;
            border-radius: 50%;
            background: white;
            box-shadow: 0 0 20px rgba(255,255,255,0.8), 0 0 40px rgba(255,255,255,0.4);
        }
        
        .cursor-style-ring {
            width: 26px;
            height: 26px;
            border-radius: 50%;
            border: 3px solid #6366f1;
            box-shadow: 0 0 15px rgba(99, 102, 241, 0.5), inset 0 0 10px rgba(99, 102, 241, 0.2);
        }
        
        .cursor-style-glow {
            width: 20px;
            height: 20px;
            border-radius: 50%;
            background: #6366f1;
            box-shadow: 0 0 30px #6366f1, 0 0 60px #6366f1, 0 0 90px rgba(99, 102, 241, 0.5);
            animation: glowCursorPulse 1.5s ease-in-out infinite;
        }
        
        @keyframes glowCursorPulse {
            0%, 100% { box-shadow: 0 0 30px #6366f1, 0 0 60px #6366f1; }
            50% { box-shadow: 0 0 40px #6366f1, 0 0 80px #6366f1, 0 0 120px rgba(99, 102, 241, 0.5); }
        }
        
        /* CINEMATIC HEADLINE */
        .cinematic-headline {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            text-align: center;
            z-index: 20;
        }
        
        .headline-text {
            font-size: 36px;
            font-weight: 700;
            color: white;
            text-shadow: 0 4px 30px rgba(0,0,0,0.8), 0 0 80px rgba(99, 102, 241, 0.4);
            letter-spacing: -0.02em;
            white-space: nowrap;
        }
        
        .headline-underline {
            width: 80px;
            height: 4px;
            background: linear-gradient(90deg, #6366f1, #8b5cf6);
            margin: 16px auto;
            border-radius: 2px;
            transform-origin: center;
            box-shadow: 0 0 20px rgba(99, 102, 241, 0.6);
        }
        
        .headline-sub {
            font-size: 18px;
            color: rgba(255,255,255,0.7);
            text-shadow: 0 2px 20px rgba(0,0,0,0.6);
            margin-top: 8px;
        }
        
        /* UI HIGHLIGHT */
        .ui-highlight {
            position: absolute;
            width: 80px;
            height: 50px;
            border: 2px solid rgba(99, 102, 241, 0.4);
            border-radius: 8px;
            background: rgba(99, 102, 241, 0.05);
            pointer-events: none;
            z-index: 10;
        }
        
        /* ========================================= */
        /* MOTION GRAPHICS STYLES */
        /* ========================================= */
        
        .motion-graphics-layer {
            position: absolute;
            inset: 0;
            pointer-events: none;
            z-index: 22;
        }
        
        /* CALLOUT ARROWS */
        .motion-callout {
            position: absolute;
            transform: translate(-50%, -50%);
            display: flex;
            flex-direction: column;
            align-items: center;
        }
        
        .callout-arrow {
            filter: drop-shadow(0 2px 8px rgba(99, 102, 241, 0.4));
        }
        
        .callout-label {
            position: absolute;
            top: -30px;
            background: rgba(99, 102, 241, 0.9);
            color: white;
            padding: 6px 14px;
            border-radius: 6px;
            font-size: 13px;
            font-weight: 600;
            white-space: nowrap;
            box-shadow: 0 4px 15px rgba(99, 102, 241, 0.4);
        }
        
        .callout-bracket {
            box-shadow: 0 0 10px rgba(99, 102, 241, 0.3);
        }
        
        /* HIGHLIGHT BOXES */
        .motion-highlight {
            position: absolute;
            border: 2px solid rgba(99, 102, 241, 0.6);
            background: rgba(99, 102, 241, 0.08);
            pointer-events: none;
        }
        
        @keyframes highlightPulse {
            0%, 100% { 
                box-shadow: 0 0 0 0 rgba(99, 102, 241, 0.4);
                border-color: rgba(99, 102, 241, 0.6);
            }
            50% { 
                box-shadow: 0 0 20px 5px rgba(99, 102, 241, 0.3);
                border-color: rgba(99, 102, 241, 0.8);
            }
        }
        
        /* KINETIC TEXT */
        .motion-text {
            position: absolute;
            transform: translate(-50%, -50%);
            font-size: 18px;
            font-weight: 700;
            color: white;
            text-shadow: 0 2px 15px rgba(0, 0, 0, 0.6), 0 0 30px rgba(99, 102, 241, 0.4);
            white-space: nowrap;
            letter-spacing: -0.02em;
        }
        
        .type-cursor {
            animation: cursorBlink 0.5s step-end infinite;
            color: #6366f1;
        }
        
        @keyframes cursorBlink {
            0%, 100% { opacity: 1; }
            50% { opacity: 0; }
        }
        
        /* REVEAL LINES */
        .motion-line {
            position: absolute;
            pointer-events: none;
        }
        
        .motion-line.underline {
            height: 3px;
            border-radius: 2px;
            box-shadow: 0 0 15px currentColor;
        }
        
        .motion-line.connector {
            filter: drop-shadow(0 0 5px rgba(99, 102, 241, 0.5));
        }
        
        /* SPARKLE EFFECTS */
        .motion-sparkle {
            position: absolute;
            transform: translate(-50%, -50%);
            display: flex;
            align-items: center;
            justify-content: center;
        }
        
        .sparkle-particle {
            position: absolute;
            border-radius: 50%;
            background: linear-gradient(135deg, #6366f1, #a855f7);
            box-shadow: 0 0 10px rgba(99, 102, 241, 0.6);
        }
        
        .sparkle-glow {
            border-radius: 50%;
            background: radial-gradient(circle, rgba(99, 102, 241, 0.4) 0%, transparent 70%);
            filter: blur(10px);
        }
        
        /* ========================================= */
        /* ULTRA CINEMATIC ADVANCED EFFECTS */
        /* ========================================= */
        
        /* GRADIENT WIPE */
        .motion-gradient {
            position: absolute;
            border-radius: 50%;
            pointer-events: none;
            filter: blur(30px);
        }
        
        /* GLASS/FROST EFFECT */
        .motion-glass {
            position: absolute;
            border-radius: 12px;
            border: 1px solid rgba(255, 255, 255, 0.2);
            pointer-events: none;
        }
        
        /* NEON GLOW */
        .motion-neon {
            position: absolute;
            border-radius: 50%;
            pointer-events: none;
            filter: blur(20px);
        }
        
        /* LIGHT RAYS */
        .motion-rays {
            position: absolute;
            width: 200px;
            height: 200px;
        }
        
        .light-ray {
            position: absolute;
            left: 50%;
            top: 50%;
            width: 3px;
            height: 100px;
            background: linear-gradient(180deg, rgba(99, 102, 241, 0.8) 0%, transparent 100%);
            transform-origin: center top;
            border-radius: 2px;
        }
        
        /* SCANNING LINE */
        .motion-scan {
            position: absolute;
            pointer-events: none;
        }
        
        .motion-scan.horizontal {
            height: 3px;
            background: linear-gradient(90deg, transparent, #6366f1, #a855f7, #6366f1, transparent);
            box-shadow: 0 0 20px rgba(99, 102, 241, 0.8), 0 0 40px rgba(99, 102, 241, 0.4);
        }
        
        .motion-scan.vertical {
            width: 3px;
            background: linear-gradient(180deg, transparent, #6366f1, #a855f7, #6366f1, transparent);
            box-shadow: 0 0 20px rgba(99, 102, 241, 0.8), 0 0 40px rgba(99, 102, 241, 0.4);
        }
        
        /* ANIMATED BADGE */
        .motion-badge {
            position: absolute;
            padding: 6px 14px;
            background: linear-gradient(135deg, #6366f1, #8b5cf6);
            color: white;
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            border-radius: 20px;
            box-shadow: 0 4px 15px rgba(99, 102, 241, 0.5);
            pointer-events: none;
        }
        
        .motion-badge.floating {
            animation: badgeFloat 2s ease-in-out infinite;
        }
        
        @keyframes badgeFloat {
            0%, 100% { transform: translate(-50%, -50%) translateY(0); }
            50% { transform: translate(-50%, -50%) translateY(-5px); }
        }
        
        /* COUNTER */
        .motion-counter {
            position: absolute;
            font-size: 42px;
            font-weight: 800;
            color: white;
            text-shadow: 0 4px 20px rgba(0, 0, 0, 0.4), 0 0 40px rgba(99, 102, 241, 0.5);
            font-variant-numeric: tabular-nums;
            letter-spacing: -0.02em;
            pointer-events: none;
        }
        
        /* SHAPE MORPH */
        .motion-morph {
            position: absolute;
            width: 60px;
            height: 60px;
            background: linear-gradient(135deg, rgba(99, 102, 241, 0.3), rgba(139, 92, 246, 0.3));
            border: 2px solid rgba(99, 102, 241, 0.5);
            pointer-events: none;
        }
        
        /* PARALLAX LAYER */
        .motion-parallax {
            position: absolute;
            width: 100px;
            height: 100px;
            border-radius: 50%;
            background: radial-gradient(circle, rgba(99, 102, 241, 0.2) 0%, transparent 70%);
            pointer-events: none;
        }
    `;
    document.head.appendChild(styles);
}

function togglePlay() {
    if (player.isPlaying) {
        pauseVideo();
    } else {
        playVideo();
    }
}

function playVideo() {
    player.isPlaying = true;
    player.startTimestamp = performance.now() - player.currentTime;
    updatePlayButton();
    animate();
}

function pauseVideo() {
    player.isPlaying = false;
    if (player.animationFrame) {
        cancelAnimationFrame(player.animationFrame);
    }
    updatePlayButton();
}

function restartVideo() {
    player.currentTime = 0;
    player.startTimestamp = performance.now();
    renderFrame(state.videoPlan, 0);
    if (!player.isPlaying) {
        playVideo();
    }
}

function seekTo(e) {
    const bar = e.currentTarget;
    const rect = bar.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    player.currentTime = percent * player.duration;
    player.startTimestamp = performance.now() - player.currentTime;
    renderFrame(state.videoPlan, player.currentTime);
}

function updatePlayButton() {
    const playIcon = document.querySelector('.play-icon');
    const pauseIcon = document.querySelector('.pause-icon');
    if (player.isPlaying) {
        playIcon.style.display = 'none';
        pauseIcon.style.display = 'block';
    } else {
        playIcon.style.display = 'block';
        pauseIcon.style.display = 'none';
    }
}

function animate() {
    if (!player.isPlaying) return;

    player.currentTime = performance.now() - player.startTimestamp;

    if (player.currentTime >= player.duration) {
        player.currentTime = player.duration;
        pauseVideo();
        renderFrame(state.videoPlan, player.currentTime);
        return;
    }

    renderFrame(state.videoPlan, player.currentTime);
    player.animationFrame = requestAnimationFrame(animate);
}

function renderFrame(plan, timeMs) {
    // Update timeline
    const progress = (timeMs / player.duration) * 100;
    document.getElementById('timelineProgress').style.width = progress + '%';
    document.getElementById('timelineHandle').style.left = progress + '%';
    document.getElementById('currentTimeDisplay').textContent = formatTime(timeMs);

    // Find current scene
    let elapsed = 0;
    let currentScene = null;
    let sceneStartTime = 0;

    for (const scene of plan.scenes) {
        const sceneDuration = scene.durationSec * 1000;
        if (timeMs >= elapsed && timeMs < elapsed + sceneDuration) {
            currentScene = scene;
            sceneStartTime = elapsed;
            break;
        }
        elapsed += sceneDuration;
    }

    if (!currentScene) {
        currentScene = plan.scenes[plan.scenes.length - 1];
        sceneStartTime = player.duration - currentScene.durationSec * 1000;
    }

    const sceneTime = timeMs - sceneStartTime;
    const sceneDuration = currentScene.durationSec * 1000;
    const sceneProgress = sceneTime / sceneDuration;

    // Render scene
    renderScene(currentScene, sceneProgress, sceneTime);
}

function renderScene(scene, progress, sceneTimeMs) {
    const container = document.getElementById('sceneContainer');
    const overlayLayer = document.getElementById('overlayLayer');
    const cursorLayer = document.getElementById('cursorLayer');

    // Get screenshot
    const screenshot = state.screenshots[scene.screenshotIndex] || state.screenshots[0];
    if (!screenshot) return;

    // =========================================
    // ULTRA CINEMATIC DYNAMIC CAMERA SYSTEM
    // Apple Keynote / Linear Launch Level
    // =========================================

    const camera = scene.camera || { type: 'zoom', from: 1, to: 1.08, anchor: 'center' };
    const actions = scene.actions || [];

    // Calculate dynamic zoom and focus based on cursor actions
    let dynamicZoom = camera.from;
    let focusX = 50;
    let focusY = 50;
    let isZoomedIn = false;

    // Timing constants
    const entryTime = 600;
    const dwellTime = 400;
    const clickDuration = 200;
    const zoomInTime = 400;
    const zoomHoldTime = 1000;
    const zoomOutTime = 800;
    const moveTime = 600;

    if (scene.kind === 'dashboard' && actions.length > 0) {
        // ULTRA DRAMATIC ZOOM - Zoom ALL THE WAY IN when explaining
        let elapsed = entryTime;

        for (let i = 0; i < actions.length; i++) {
            const action = actions[i];
            const clickStart = elapsed + dwellTime;
            const clickEnd = clickStart + clickDuration;
            const zoomPeakStart = clickStart - 100;
            const zoomPeakEnd = clickEnd + zoomHoldTime;
            const nextActionStart = clickEnd + moveTime + zoomHoldTime;

            // ANTICIPATION - Start zooming in as cursor approaches
            if (sceneTimeMs >= elapsed && sceneTimeMs < clickStart) {
                const anticipation = (sceneTimeMs - elapsed) / dwellTime;
                // Zoom to 1.3x during approach
                const zoomAmount = easeOutCubic(anticipation) * 0.3;
                dynamicZoom = camera.from + zoomAmount;
                focusX = action.x * 100;
                focusY = action.y * 100;
                isZoomedIn = anticipation > 0.5;
            }
            // MEGA ZOOM IN during click - UP TO 1.6x (60% zoom!)
            else if (sceneTimeMs >= clickStart && sceneTimeMs < clickEnd + zoomHoldTime) {
                const zoomProgress = Math.min(1, (sceneTimeMs - clickStart) / zoomInTime);
                // ZOOM ALL THE WAY IN - 1.6x scale!
                dynamicZoom = camera.from + 0.3 + easeOutElastic(zoomProgress) * 0.3;
                focusX = action.x * 100;
                focusY = action.y * 100;
                isZoomedIn = true;
            }
            // DRAMATIC ZOOM OUT to reveal
            else if (sceneTimeMs >= clickEnd + zoomHoldTime && sceneTimeMs < nextActionStart) {
                const zoomOutProgress = (sceneTimeMs - (clickEnd + zoomHoldTime)) / zoomOutTime;
                // Zoom all the way back out
                dynamicZoom = camera.from + 0.6 - easeInOutCubic(Math.min(1, zoomOutProgress)) * 0.55;
                focusX = action.x * 100;
                focusY = action.y * 100;
                isZoomedIn = zoomOutProgress < 0.3;
            }

            elapsed = nextActionStart;
        }

        // Breathing effect
        const breathe = Math.sin(sceneTimeMs / 600) * 0.02;
        dynamicZoom += breathe;

    } else {
        // LANDING SCENE - Smooth dramatic zoom
        const zoomProgress = easeOutElastic(Math.min(progress * 1.2, 1));
        dynamicZoom = camera.from + (camera.to - camera.from) * zoomProgress;

        // Anchor-based focus
        if (camera.anchor === 'top') { focusY = 30; }
        else if (camera.anchor === 'bottom') { focusY = 70; }
        else if (camera.anchor === 'left') { focusX = 30; }
        else if (camera.anchor === 'right') { focusX = 70; }
    }

    // AGGRESSIVE PAN - Much more movement
    const panX = (focusX - 50) * 0.05 + Math.sin(progress * Math.PI * 2) * 0.4;
    const panY = (focusY - 50) * 0.05 + Math.cos(progress * Math.PI * 1.5) * 0.3;

    // DRAMATIC ROTATION when zoomed
    const rotationAmount = isZoomedIn ? 0.8 : 0.2;
    const rotation = Math.sin(progress * Math.PI) * rotationAmount;

    // DYNAMIC ORIGIN - Follows cursor for zoom focus
    let originX = focusX + Math.sin(progress * Math.PI * 3) * 3;
    let originY = focusY + Math.cos(progress * Math.PI * 2) * 2;

    // DEPTH OF FIELD SIMULATION - Blur edges when zoomed in
    const blurAmount = isZoomedIn ? 0 : 0;
    const vignetteStrength = isZoomedIn ? 0.5 : 0.3;

    // COLOR GRADING - More contrast when zoomed in
    const contrast = 1.03 + (isZoomedIn ? 0.05 : 0);
    const saturation = 1.08 + (isZoomedIn ? 0.05 : 0);
    const brightness = 1 + progress * 0.02 + (isZoomedIn ? 0.02 : 0);

    container.innerHTML = `
        <img src="${screenshot.dataUrl}" 
             style="transform: scale(${dynamicZoom}) translate(${panX}%, ${panY}%) rotate(${rotation}deg);
                    transform-origin: ${originX}% ${originY}%;
                    filter: contrast(${contrast}) saturate(${saturation}) brightness(${brightness});
                    transition: transform 0.15s cubic-bezier(0.34, 1.56, 0.64, 1);">
    `;

    // Build overlay HTML with multiple effects
    let overlayHTML = '';
    let cursorHTML = '';

    // DYNAMIC VIGNETTE - Intensifies during zoom
    const vignetteIntensity = isZoomedIn ? 0.6 : 0.35;
    overlayHTML += `
        <div class="dynamic-vignette" style="
            background: radial-gradient(
                ellipse 70% 70% at ${focusX}% ${focusY}%,
                transparent 0%,
                rgba(0,0,0,${vignetteIntensity * 0.3}) 40%,
                rgba(0,0,0,${vignetteIntensity}) 100%
            );
        "></div>
    `;

    // CINEMATIC LETTERBOX - For ultra-premium feel
    if (isZoomedIn) {
        overlayHTML += `
            <div class="letterbox-top" style="height: 3%; opacity: 0.8;"></div>
            <div class="letterbox-bottom" style="height: 3%; opacity: 0.8;"></div>
        `;
    }

    // FLOATING PARTICLES - Always visible, creates depth
    overlayHTML += renderFloatingParticles(sceneTimeMs);

    // SPOTLIGHT/FOCUS EFFECT - Dramatic focus on action point
    if (scene.kind === 'dashboard' && scene.actions?.length) {
        const focusPoint = getCurrentFocusPoint(scene, sceneTimeMs);
        const spotlightSize = isZoomedIn ? '40% 40%' : '60% 60%';
        const spotlightIntensity = isZoomedIn ? 0.5 : 0.3;
        overlayHTML += `
            <div class="focus-spotlight" style="
                background: radial-gradient(
                    ellipse ${spotlightSize} at ${focusPoint.x}% ${focusPoint.y}%,
                    transparent 0%,
                    rgba(0,0,0,${spotlightIntensity * 0.5}) 50%,
                    rgba(0,0,0,${spotlightIntensity}) 100%
                );
            "></div>
        `;
    }

    // LANDING SCENE - Cinematic headline reveal
    if (scene.kind === 'landing' && scene.headline) {
        overlayHTML += renderCinematicHeadline(scene, progress, sceneTimeMs);
    }

    // DASHBOARD SCENE - Cursor with trail and interactions
    if (scene.kind === 'dashboard' && scene.actions?.length) {
        const cursorData = renderCinematicCursor(scene, sceneTimeMs);
        cursorHTML = cursorData.html;
        overlayHTML += cursorData.tooltips;
        overlayHTML += cursorData.highlights;
    }

    // AMBIENT GLOW - Breathing effect with zoom intensity
    const glowBase = isZoomedIn ? 0.15 : 0.1;
    const glowIntensity = glowBase + Math.sin(sceneTimeMs / 1000) * 0.05;
    overlayHTML += `
        <div class="ambient-glow" style="
            background: radial-gradient(
                ellipse at ${focusX}% ${focusY}%,
                rgba(99, 102, 241, ${glowIntensity}) 0%,
                transparent 50%
            );
        "></div>
    `;

    // MOTION GRAPHICS - Render callouts, highlights, text, etc.
    if (scene.motionGraphics && scene.motionGraphics.length > 0) {
        overlayHTML += renderMotionGraphics(scene.motionGraphics, sceneTimeMs);
    }

    overlayLayer.innerHTML = overlayHTML;
    cursorLayer.innerHTML = cursorHTML;
}

// =========================================
//  Motion Graphics Rendering
// =========================================

function renderMotionGraphics(graphics, sceneTimeMs) {
    let html = '<div class="motion-graphics-layer">';
    const sceneTimeSec = sceneTimeMs / 1000;

    for (const mg of graphics) {
        const startTime = mg.t || 0;
        const duration = mg.duration || 1;
        const endTime = startTime + duration;

        // Check if this motion graphic should be visible
        if (sceneTimeSec < startTime) continue;

        const elapsed = sceneTimeSec - startTime;
        const progress = Math.min(1, elapsed / duration);

        switch (mg.type) {
            case 'callout':
                html += renderCallout(mg, progress);
                break;
            case 'highlight':
                html += renderHighlight(mg, progress);
                break;
            case 'text':
                html += renderKineticText(mg, progress, elapsed);
                break;
            case 'line':
                html += renderRevealLine(mg, progress);
                break;
            case 'sparkle':
                html += renderSparkle(mg, progress, sceneTimeMs);
                break;
            case 'gradient':
                html += renderGradient(mg, progress, sceneTimeMs);
                break;
            case 'glass':
                html += renderGlass(mg, progress);
                break;
            case 'neon':
                html += renderNeon(mg, progress, sceneTimeMs);
                break;
            case 'rays':
                html += renderRays(mg, progress, sceneTimeMs);
                break;
            case 'scan':
                html += renderScan(mg, progress);
                break;
            case 'badge':
                html += renderBadge(mg, progress);
                break;
            case 'counter':
                html += renderCounter(mg, progress);
                break;
            case 'morph':
                html += renderMorph(mg, progress);
                break;
            case 'parallax':
                html += renderParallax(mg, progress, sceneTimeMs);
                break;
        }
    }

    html += '</div>';
    return html;
}

function renderCallout(mg, progress) {
    const config = mg.config || {};
    const direction = config.direction || 'down';
    const style = config.style || 'arrow';
    const text = config.text || '';
    const x = mg.x * 100;
    const y = mg.y * 100;

    const drawProgress = easeOutCubic(Math.min(1, progress * 2));
    const opacity = easeOutCubic(Math.min(1, progress * 3));

    // Arrow path based on direction
    let arrowPath = '';
    let arrowTransform = '';
    const arrowLength = 40;

    switch (direction) {
        case 'down':
            arrowPath = `M0,0 L0,${arrowLength * drawProgress}`;
            arrowTransform = 'translate(0, -45px)';
            break;
        case 'up':
            arrowPath = `M0,${arrowLength} L0,${arrowLength * (1 - drawProgress)}`;
            arrowTransform = 'translate(0, 45px) rotate(180deg)';
            break;
        case 'left':
            arrowPath = `M${arrowLength},0 L${arrowLength * (1 - drawProgress)},0`;
            arrowTransform = 'translate(45px, 0)';
            break;
        case 'right':
            arrowPath = `M0,0 L${arrowLength * drawProgress},0`;
            arrowTransform = 'translate(-45px, 0)';
            break;
    }

    let arrowSvg = '';
    if (style === 'arrow') {
        arrowSvg = `
            <svg class="callout-arrow" width="50" height="50" style="transform: ${arrowTransform}; opacity: ${opacity};">
                <defs>
                    <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                        <polygon points="0 0, 10 3.5, 0 7" fill="#6366f1" />
                    </marker>
                </defs>
                <path d="${arrowPath}" stroke="#6366f1" stroke-width="3" fill="none" 
                      marker-end="url(#arrowhead)" stroke-linecap="round"/>
            </svg>
        `;
    } else if (style === 'bracket') {
        arrowSvg = `
            <div class="callout-bracket" style="
                width: ${30 * drawProgress}px;
                height: 30px;
                border: 3px solid #6366f1;
                border-right: none;
                border-radius: 8px 0 0 8px;
                opacity: ${opacity};
            "></div>
        `;
    }

    return `
        <div class="motion-callout" style="left: ${x}%; top: ${y}%;">
            ${arrowSvg}
            ${text ? `<span class="callout-label" style="opacity: ${opacity};">${text}</span>` : ''}
        </div>
    `;
}

function renderHighlight(mg, progress) {
    const config = mg.config || {};
    const style = config.style || 'pulse';
    const shape = config.shape || 'rectangle';
    const width = (config.width || 0.1) * 100;
    const height = (config.height || 0.06) * 100;
    const x = mg.x * 100;
    const y = mg.y * 100;

    const scale = easeOutElastic(Math.min(1, progress * 1.5));
    const opacity = 0.6 + Math.sin(progress * Math.PI * 4) * 0.2;

    let borderRadius = shape === 'circle' ? '50%' : shape === 'pill' ? '100px' : '8px';

    let animationStyle = '';
    if (style === 'pulse') {
        animationStyle = `animation: highlightPulse 1s ease-in-out infinite;`;
    } else if (style === 'glow') {
        animationStyle = `box-shadow: 0 0 30px rgba(99, 102, 241, 0.6), inset 0 0 20px rgba(99, 102, 241, 0.2);`;
    }

    return `
        <div class="motion-highlight" style="
            left: ${x}%;
            top: ${y}%;
            width: ${width}%;
            height: ${height}%;
            border-radius: ${borderRadius};
            transform: translate(-50%, -50%) scale(${scale});
            opacity: ${opacity};
            ${animationStyle}
        "></div>
    `;
}

function renderKineticText(mg, progress, elapsed) {
    const config = mg.config || {};
    const animation = config.animation || 'fade';
    const content = config.content || '';
    const x = mg.x * 100;
    const y = mg.y * 100;

    let textHtml = '';

    if (animation === 'typewriter') {
        const charsToShow = Math.floor(content.length * Math.min(1, progress * 2));
        const visibleText = content.substring(0, charsToShow);
        const cursor = progress < 0.5 ? '<span class="type-cursor">|</span>' : '';
        textHtml = `<span>${visibleText}${cursor}</span>`;
    } else if (animation === 'fade') {
        const opacity = easeOutCubic(Math.min(1, progress * 2));
        textHtml = `<span style="opacity: ${opacity};">${content}</span>`;
    } else if (animation === 'slide') {
        const slideProgress = easeOutCubic(Math.min(1, progress * 2));
        const translateY = (1 - slideProgress) * 30;
        const opacity = slideProgress;
        textHtml = `<span style="transform: translateY(${translateY}px); opacity: ${opacity};">${content}</span>`;
    }

    return `
        <div class="motion-text" style="left: ${x}%; top: ${y}%;">
            ${textHtml}
        </div>
    `;
}

function renderRevealLine(mg, progress) {
    const config = mg.config || {};
    const style = config.style || 'underline';
    const color = config.color || '#6366f1';
    const x = mg.x * 100;
    const y = mg.y * 100;

    const lineProgress = easeOutCubic(Math.min(1, progress * 1.5));

    if (style === 'underline') {
        return `
            <div class="motion-line underline" style="
                left: ${x - 5}%;
                top: ${y}%;
                width: ${10 * lineProgress}%;
                background: ${color};
            "></div>
        `;
    } else if (style === 'connector') {
        return `
            <svg class="motion-line connector" style="left: ${x}%; top: ${y}%;" width="100" height="50">
                <path d="M0,25 Q50,0 ${100 * lineProgress},25" stroke="${color}" stroke-width="2" fill="none"/>
            </svg>
        `;
    }

    return '';
}

function renderSparkle(mg, progress, timeMs) {
    const config = mg.config || {};
    const style = config.style || 'burst';
    const x = mg.x * 100;
    const y = mg.y * 100;

    const burstProgress = easeOutCubic(Math.min(1, progress * 3));
    let sparkleHTML = '';

    if (style === 'burst') {
        const particleCount = 8;
        for (let i = 0; i < particleCount; i++) {
            const angle = (i / particleCount) * Math.PI * 2;
            const distance = burstProgress * 40;
            const px = Math.cos(angle) * distance;
            const py = Math.sin(angle) * distance;
            const opacity = 1 - burstProgress;
            const size = 4 + Math.sin(timeMs / 100 + i) * 2;

            sparkleHTML += `
                <div class="sparkle-particle" style="
                    transform: translate(${px}px, ${py}px);
                    opacity: ${opacity};
                    width: ${size}px;
                    height: ${size}px;
                "></div>
            `;
        }
    } else if (style === 'glow') {
        const glowSize = 80 + Math.sin(timeMs / 200) * 20;
        const glowOpacity = 0.3 + Math.sin(timeMs / 150) * 0.2;
        sparkleHTML = `
            <div class="sparkle-glow" style="
                width: ${glowSize}px;
                height: ${glowSize}px;
                opacity: ${glowOpacity};
            "></div>
        `;
    }

    return `
        <div class="motion-sparkle" style="left: ${x}%; top: ${y}%;">
            ${sparkleHTML}
        </div>
    `;
}

// ULTRA CINEMATIC: Gradient Wipe Effect
function renderGradient(mg, progress, timeMs) {
    const config = mg.config || {};
    const style = config.style || 'radial';
    const colors = config.colors || ['#6366f1', '#8b5cf6'];
    const x = mg.x * 100;
    const y = mg.y * 100;

    const scale = easeOutElastic(Math.min(1, progress * 1.5));
    const rotation = (timeMs / 50) % 360;
    const opacity = easeOutCubic(Math.min(1, progress * 2));

    let gradientStyle = '';
    if (style === 'radial') {
        gradientStyle = `radial-gradient(circle, ${colors[0]} 0%, ${colors[1] || colors[0]} 50%, transparent 70%)`;
    } else if (style === 'sweep') {
        gradientStyle = `conic-gradient(from ${rotation}deg, ${colors.join(', ')}, transparent)`;
    } else {
        gradientStyle = `linear-gradient(${style === 'vertical' ? '180deg' : '90deg'}, ${colors[0]}, ${colors[1] || colors[0]}, transparent)`;
    }

    return `
        <div class="motion-gradient" style="
            left: ${x}%;
            top: ${y}%;
            width: ${150 * scale}px;
            height: ${150 * scale}px;
            background: ${gradientStyle};
            opacity: ${opacity * 0.4};
            transform: translate(-50%, -50%) scale(${scale});
        "></div>
    `;
}

// ULTRA CINEMATIC: Glass/Frost Effect
function renderGlass(mg, progress) {
    const config = mg.config || {};
    const style = config.style || 'frost';
    const x = mg.x * 100;
    const y = mg.y * 100;
    const width = (config.width || 0.15) * 100;
    const height = (config.height || 0.1) * 100;

    const scale = easeOutElastic(Math.min(1, progress * 1.2));
    const opacity = easeOutCubic(Math.min(1, progress * 2));

    let glassStyle = '';
    if (style === 'frost') {
        glassStyle = 'backdrop-filter: blur(10px); background: rgba(255,255,255,0.1);';
    } else if (style === 'prism') {
        glassStyle = 'background: linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.2), rgba(236,72,153,0.2));';
    } else {
        glassStyle = 'backdrop-filter: blur(5px); background: rgba(0,0,0,0.2);';
    }

    return `
        <div class="motion-glass" style="
            left: ${x}%;
            top: ${y}%;
            width: ${width}%;
            height: ${height}%;
            transform: translate(-50%, -50%) scale(${scale});
            opacity: ${opacity};
            ${glassStyle}
        "></div>
    `;
}

// ULTRA CINEMATIC: Neon Glow Effect
function renderNeon(mg, progress, timeMs) {
    const config = mg.config || {};
    const color = config.color || '#6366f1';
    const intensity = config.intensity || 'medium';
    const x = mg.x * 100;
    const y = mg.y * 100;

    const scale = easeOutCubic(Math.min(1, progress * 1.5));
    const pulse = 0.8 + Math.sin(timeMs / 200) * 0.2;
    const opacity = easeOutCubic(Math.min(1, progress * 2)) * pulse;

    const intensityValues = { low: 20, medium: 40, high: 60 };
    const blur = intensityValues[intensity] || 40;

    return `
        <div class="motion-neon" style="
            left: ${x}%;
            top: ${y}%;
            width: ${80 * scale}px;
            height: ${80 * scale}px;
            background: ${color};
            box-shadow: 0 0 ${blur}px ${color}, 0 0 ${blur * 2}px ${color}, 0 0 ${blur * 3}px ${color};
            opacity: ${opacity * 0.6};
            transform: translate(-50%, -50%) scale(${scale * pulse});
        "></div>
    `;
}

// ULTRA CINEMATIC: Light Rays Effect
function renderRays(mg, progress, timeMs) {
    const config = mg.config || {};
    const style = config.style || 'radial';
    const intensity = config.intensity || 0.5;
    const x = mg.x * 100;
    const y = mg.y * 100;

    const rotation = (timeMs / 100) % 360;
    const scale = easeOutCubic(Math.min(1, progress * 1.5));
    const opacity = easeOutCubic(Math.min(1, progress * 2)) * intensity;

    let raysHTML = '';
    const rayCount = 8;

    for (let i = 0; i < rayCount; i++) {
        const angle = (i / rayCount) * 360 + rotation;
        const rayOpacity = 0.3 + Math.sin((timeMs / 300) + i) * 0.2;
        raysHTML += `
            <div class="light-ray" style="
                transform: rotate(${angle}deg);
                opacity: ${rayOpacity * opacity};
            "></div>
        `;
    }

    return `
        <div class="motion-rays" style="left: ${x}%; top: ${y}%; transform: translate(-50%, -50%) scale(${scale});">
            ${raysHTML}
        </div>
    `;
}

// ULTRA CINEMATIC: Scanning Line Effect
function renderScan(mg, progress) {
    const config = mg.config || {};
    const direction = config.direction || 'horizontal';
    const style = config.style || 'glow';
    const x = mg.x * 100;
    const y = mg.y * 100;

    const scanPosition = progress * 100;
    const opacity = progress < 0.1 ? progress * 10 : progress > 0.9 ? (1 - progress) * 10 : 1;

    if (direction === 'horizontal') {
        return `
            <div class="motion-scan horizontal" style="
                left: 0;
                top: ${scanPosition}%;
                width: 100%;
                opacity: ${opacity};
            "></div>
        `;
    } else {
        return `
            <div class="motion-scan vertical" style="
                left: ${scanPosition}%;
                top: 0;
                height: 100%;
                opacity: ${opacity};
            "></div>
        `;
    }
}

// ULTRA CINEMATIC: Animated Badge
function renderBadge(mg, progress) {
    const config = mg.config || {};
    const text = config.text || 'NEW';
    const style = config.style || 'pill';
    const x = mg.x * 100;
    const y = mg.y * 100;

    const scale = easeOutElastic(Math.min(1, progress * 1.5));
    const opacity = easeOutCubic(Math.min(1, progress * 3));
    const bounce = 1 + Math.sin(progress * Math.PI * 4) * 0.05;

    let badgeStyle = '';
    if (style === 'floating') {
        badgeStyle = 'animation: badgeFloat 2s ease-in-out infinite;';
    } else if (style === 'corner') {
        badgeStyle = 'border-radius: 0 0 8px 8px;';
    }

    return `
        <div class="motion-badge ${style}" style="
            left: ${x}%;
            top: ${y}%;
            transform: translate(-50%, -50%) scale(${scale * bounce});
            opacity: ${opacity};
            ${badgeStyle}
        ">
            ${text}
        </div>
    `;
}

// ULTRA CINEMATIC: Counter Animation
function renderCounter(mg, progress) {
    const config = mg.config || {};
    const from = config.from || 0;
    const to = config.to || 100;
    const prefix = config.prefix || '';
    const suffix = config.suffix || '';
    const x = mg.x * 100;
    const y = mg.y * 100;

    const currentValue = Math.round(from + (to - from) * easeOutCubic(progress));
    const scale = easeOutElastic(Math.min(1, progress * 1.2));
    const opacity = easeOutCubic(Math.min(1, progress * 2));

    return `
        <div class="motion-counter" style="
            left: ${x}%;
            top: ${y}%;
            transform: translate(-50%, -50%) scale(${scale});
            opacity: ${opacity};
        ">
            ${prefix}${currentValue}${suffix}
        </div>
    `;
}

// ULTRA CINEMATIC: Shape Morphing
function renderMorph(mg, progress) {
    const config = mg.config || {};
    const from = config.from || 'circle';
    const to = config.to || 'square';
    const x = mg.x * 100;
    const y = mg.y * 100;

    const morphProgress = easeInOutCubic(progress);
    const opacity = easeOutCubic(Math.min(1, progress * 2));

    // Border radius interpolation
    const shapes = {
        circle: 50,
        square: 8,
        star: 20
    };

    const fromRadius = shapes[from] || 50;
    const toRadius = shapes[to] || 8;
    const currentRadius = fromRadius + (toRadius - fromRadius) * morphProgress;

    return `
        <div class="motion-morph" style="
            left: ${x}%;
            top: ${y}%;
            border-radius: ${currentRadius}%;
            transform: translate(-50%, -50%) rotate(${morphProgress * 180}deg);
            opacity: ${opacity * 0.6};
        "></div>
    `;
}

// ULTRA CINEMATIC: Parallax Depth Effect
function renderParallax(mg, progress, timeMs) {
    const config = mg.config || {};
    const depth = config.depth || 0.5;
    const direction = config.direction || 'up';
    const x = mg.x * 100;
    const y = mg.y * 100;

    const movement = Math.sin(timeMs / 1000) * 20 * depth;
    let translateX = 0, translateY = 0;

    switch (direction) {
        case 'up': translateY = -movement; break;
        case 'down': translateY = movement; break;
        case 'left': translateX = -movement; break;
        case 'right': translateX = movement; break;
    }

    const scale = easeOutCubic(Math.min(1, progress * 1.5));
    const opacity = easeOutCubic(Math.min(1, progress * 2)) * (0.3 + depth * 0.4);

    return `
        <div class="motion-parallax" style="
            left: ${x}%;
            top: ${y}%;
            transform: translate(calc(-50% + ${translateX}px), calc(-50% + ${translateY}px)) scale(${scale});
            opacity: ${opacity};
        "></div>
    `;
}

function renderFloatingParticles(timeMs) {
    const particles = [];
    const particleCount = 12;

    for (let i = 0; i < particleCount; i++) {
        const seed = i * 137.5; // Golden angle for distribution
        const x = 10 + (seed % 80);
        const baseY = (seed * 1.3) % 100;
        const y = baseY + Math.sin((timeMs / 2000) + i) * 10;
        const opacity = 0.1 + Math.sin((timeMs / 1500) + i * 0.5) * 0.1;
        const size = 2 + (i % 3) * 2;
        const blur = i % 2 === 0 ? 'blur(1px)' : '';

        particles.push(`
            <div class="floating-particle" style="
                left: ${x}%;
                top: ${y}%;
                width: ${size}px;
                height: ${size}px;
                opacity: ${opacity};
                filter: ${blur};
            "></div>
        `);
    }

    return `<div class="particles-container">${particles.join('')}</div>`;
}

function getCurrentFocusPoint(scene, sceneTimeMs) {
    const actions = scene.actions || [];
    if (actions.length === 0) return { x: 50, y: 50 };

    const entryTime = 600;
    const moveTime = 500;
    const dwellTime = 800;

    if (sceneTimeMs < entryTime) {
        const progress = sceneTimeMs / entryTime;
        return {
            x: easeOutCubic(progress) * actions[0].x * 100,
            y: 50 + (actions[0].y * 100 - 50) * easeOutCubic(progress)
        };
    }

    let elapsed = entryTime;
    for (let i = 0; i < actions.length; i++) {
        const actionEnd = elapsed + dwellTime;
        const nextMoveEnd = actionEnd + moveTime;

        if (sceneTimeMs < actionEnd) {
            return { x: actions[i].x * 100, y: actions[i].y * 100 };
        }

        if (i < actions.length - 1 && sceneTimeMs < nextMoveEnd) {
            const moveProgress = (sceneTimeMs - actionEnd) / moveTime;
            return {
                x: actions[i].x * 100 + (actions[i + 1].x - actions[i].x) * 100 * easeInOutCubic(moveProgress),
                y: actions[i].y * 100 + (actions[i + 1].y - actions[i].y) * 100 * easeInOutCubic(moveProgress)
            };
        }

        elapsed = nextMoveEnd;
    }

    return { x: actions[actions.length - 1].x * 100, y: actions[actions.length - 1].y * 100 };
}

function renderCinematicHeadline(scene, progress, sceneTimeMs) {
    // Staggered letter reveal
    const headline = scene.headline || '';
    const sub = scene.sub || '';

    const letterDelay = 30; // ms per letter
    const headlineChars = headline.split('').map((char, i) => {
        const charProgress = Math.max(0, Math.min(1, (sceneTimeMs - i * letterDelay) / 200));
        const opacity = easeOutCubic(charProgress);
        const translateY = (1 - charProgress) * 20;
        return `<span style="opacity: ${opacity}; transform: translateY(${translateY}px); display: inline-block;">${char === ' ' ? '&nbsp;' : char}</span>`;
    }).join('');

    const subDelay = headline.length * letterDelay + 200;
    const subProgress = Math.max(0, Math.min(1, (sceneTimeMs - subDelay) / 400));
    const subOpacity = easeOutCubic(subProgress);
    const subTranslateY = (1 - subProgress) * 15;

    // Glowing underline that animates
    const underlineProgress = Math.max(0, Math.min(1, (sceneTimeMs - 300) / 600));

    return `
        <div class="cinematic-headline" style="opacity: 1;">
            <h1 class="headline-text">${headlineChars}</h1>
            <div class="headline-underline" style="transform: scaleX(${easeOutCubic(underlineProgress)});"></div>
            ${sub ? `<p class="headline-sub" style="opacity: ${subOpacity}; transform: translateY(${subTranslateY}px);">${sub}</p>` : ''}
        </div>
    `;
}

function renderCinematicCursor(scene, sceneTimeMs) {
    const actions = scene.actions || [];
    if (actions.length === 0) return { html: '', tooltips: '', highlights: '' };

    const entryTime = 600;
    const dwellTime = 400;
    const clickDuration = 200;
    const moveTime = 500;
    const tooltipDelay = 150;

    let cursorX = -15;
    let cursorY = 50;
    let isClicking = false;
    let cursorScale = 1;
    let trailPoints = [];

    // Calculate cursor position with smooth interpolation
    if (sceneTimeMs < entryTime) {
        const p = easeOutCubic(sceneTimeMs / entryTime);
        cursorX = -15 + (actions[0].x * 100 + 15) * p;
        cursorY = 50 + (actions[0].y * 100 - 50) * p;

        // Generate trail during entry
        for (let i = 0; i < 5; i++) {
            const trailProgress = Math.max(0, p - i * 0.08);
            trailPoints.push({
                x: -15 + (actions[0].x * 100 + 15) * trailProgress,
                y: 50 + (actions[0].y * 100 - 50) * trailProgress,
                opacity: 0.3 - i * 0.06
            });
        }
    } else {
        let elapsed = entryTime;

        for (let i = 0; i < actions.length; i++) {
            const dwellEnd = elapsed + dwellTime;
            const clickEnd = dwellEnd + clickDuration;
            const moveEnd = clickEnd + moveTime;

            if (sceneTimeMs < dwellEnd) {
                // Slight hover animation
                const hoverProgress = (sceneTimeMs - elapsed) / dwellTime;
                cursorX = actions[i].x * 100 + Math.sin(hoverProgress * Math.PI * 4) * 0.3;
                cursorY = actions[i].y * 100 + Math.cos(hoverProgress * Math.PI * 3) * 0.2;
                cursorScale = 1 + Math.sin(hoverProgress * Math.PI * 2) * 0.05;
                break;
            }

            if (sceneTimeMs < clickEnd) {
                cursorX = actions[i].x * 100;
                cursorY = actions[i].y * 100;
                isClicking = true;
                const clickProgress = (sceneTimeMs - dwellEnd) / clickDuration;
                cursorScale = 1 - Math.sin(clickProgress * Math.PI) * 0.2;
                break;
            }

            if (i < actions.length - 1 && sceneTimeMs < moveEnd) {
                const moveProgress = easeInOutCubic((sceneTimeMs - clickEnd) / moveTime);
                const prevX = actions[i].x * 100;
                const prevY = actions[i].y * 100;
                const nextX = actions[i + 1].x * 100;
                const nextY = actions[i + 1].y * 100;

                cursorX = prevX + (nextX - prevX) * moveProgress;
                cursorY = prevY + (nextY - prevY) * moveProgress;

                // Trail during movement
                for (let t = 0; t < 6; t++) {
                    const trailProgress = Math.max(0, moveProgress - t * 0.05);
                    trailPoints.push({
                        x: prevX + (nextX - prevX) * trailProgress,
                        y: prevY + (nextY - prevY) * trailProgress,
                        opacity: 0.25 - t * 0.04
                    });
                }
                break;
            }

            elapsed = moveEnd;
            cursorX = actions[i].x * 100;
            cursorY = actions[i].y * 100;
        }
    }

    // Build cursor HTML with trail
    let cursorHTML = '';

    // Render trail first (behind cursor)
    trailPoints.forEach((point, i) => {
        const size = 8 - i * 1;
        cursorHTML += `
            <div class="cursor-trail" style="
                left: ${point.x}%;
                top: ${point.y}%;
                width: ${size}px;
                height: ${size}px;
                opacity: ${point.opacity};
            "></div>
        `;
    });

    // Main cursor with glow
    cursorHTML += `
        <div class="player-cursor" style="
            left: ${cursorX}%;
            top: ${cursorY}%;
            transform: scale(${cursorScale});
        ">
            <div class="cursor-glow-ring"></div>
            ${getCursorSVG()}
        </div>
    `;

    // Click effects
    if (isClicking) {
        cursorHTML += `
            <div class="click-ripple" style="left: ${cursorX}%; top: ${cursorY}%;"></div>
            <div class="click-ripple-inner" style="left: ${cursorX}%; top: ${cursorY}%;"></div>
        `;
    }

    // Tooltips with stagger
    let tooltipsHTML = '';
    let elapsed = entryTime + dwellTime + clickDuration + tooltipDelay;

    for (let i = 0; i < actions.length; i++) {
        if (sceneTimeMs >= elapsed) {
            const action = actions[i];
            const tooltipAge = sceneTimeMs - elapsed;
            const tooltipProgress = Math.min(1, tooltipAge / 300);
            const scale = easeOutElastic(tooltipProgress);
            const opacity = easeOutCubic(Math.min(1, tooltipProgress * 2));

            // Position tooltip to avoid cursor
            const tooltipX = action.x > 0.7 ? action.x * 100 - 25 : action.x * 100 + 3;
            const alignRight = action.x > 0.7;

            tooltipsHTML += `
                <div class="player-tooltip visible" style="
                    left: ${action.x * 100}%;
                    top: ${action.y * 100}%;
                    transform: translate(${alignRight ? '-110%' : '15px'}, -50%) scale(${scale});
                    opacity: ${opacity};
                ">
                    <div class="tooltip-indicator"></div>
                    <div class="player-tooltip-title">${action.tooltip?.title || 'Feature'}</div>
                    <div class="player-tooltip-body">${action.tooltip?.body || ''}</div>
                </div>
            `;
        }
        elapsed += dwellTime + clickDuration + moveTime + tooltipDelay;
    }

    // UI Highlight boxes around click targets
    let highlightsHTML = '';
    elapsed = entryTime;

    for (let i = 0; i < actions.length; i++) {
        const highlightStart = elapsed;
        const highlightEnd = elapsed + dwellTime + clickDuration;

        if (sceneTimeMs >= highlightStart && sceneTimeMs < highlightEnd + 500) {
            const action = actions[i];
            const age = sceneTimeMs - highlightStart;
            const pulseProgress = Math.sin(age / 150) * 0.5 + 0.5;

            highlightsHTML += `
                <div class="ui-highlight" style="
                    left: ${action.x * 100 - 3}%;
                    top: ${action.y * 100 - 2}%;
                    opacity: ${0.3 + pulseProgress * 0.3};
                "></div>
            `;
        }

        elapsed += dwellTime + clickDuration + moveTime;
    }

    return { html: cursorHTML, tooltips: tooltipsHTML, highlights: highlightsHTML };
}

function getCursorSVG() {
    switch (state.selectedCursor) {
        case 'circle':
            return `<div class="cursor-style-circle"></div>`;
        case 'dot':
            return `<div class="cursor-style-dot"></div>`;
        case 'ring':
            return `<div class="cursor-style-ring"></div>`;
        case 'glow':
            return `<div class="cursor-style-glow"></div>`;
        default:
            return `<svg width="28" height="28" viewBox="0 0 24 24" class="cursor-style-default">
                <path fill="white" stroke="#000" stroke-width="1.2" d="M5.5 3.21V20.8c0 .45.54.67.85.35l4.86-4.86a.5.5 0 0 1 .35-.15h6.87c.48 0 .72-.58.38-.92L6.35 2.78a.5.5 0 0 0-.85.43z"/>
            </svg>`;
    }
}

function formatTime(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
}

function easeOutElastic(t) {
    const c4 = (2 * Math.PI) / 3;
    return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
}

// =========================================
//  Export
// =========================================

async function handleExport() {
    if (!state.videoPlan) return;

    showLoading('Preparing video export...');
    setLoadingText('This feature requires server-side rendering with Remotion');

    // In a real implementation, this would call a backend to render with Remotion
    setTimeout(() => {
        hideLoading();
        addMessage('ai', `
      <p>🎬 <strong>Export ready!</strong></p>
      <p>To render the final MP4, you'll need to run the server-side renderer:</p>
      <div style="background: rgba(0,0,0,0.3); border-radius: 8px; padding: 12px; margin-top: 12px; font-family: monospace; font-size: 12px;">
        npm run generate ./screenshots
      </div>
      <p style="margin-top: 12px; font-size: 13px; color: rgba(255,255,255,0.5);">
        The video plan has been saved. Check the console for the full JSON.
      </p>
    `, true);

        console.log('Video Plan for Export:', JSON.stringify(state.videoPlan, null, 2));
    }, 2000);
}

// =========================================
//  Loading
// =========================================

function showLoading(text = 'Processing...') {
    elements.loadingOverlay.classList.add('active');
    elements.loadingText.textContent = text;
}

function setLoadingText(text) {
    elements.loadingText.textContent = text;
}

function hideLoading() {
    elements.loadingOverlay.classList.remove('active');
}

// =========================================
//  CSS Animations (injected)
// =========================================

const style = document.createElement('style');
style.textContent = `
  @keyframes fadeInUp {
    from {
      opacity: 0;
      transform: translate(-50%, -40%);
    }
    to {
      opacity: 1;
      transform: translate(-50%, -50%);
    }
  }
  
  @keyframes tooltipIn {
    from {
      opacity: 0;
      transform: translate(10px, -50%) scale(0.9);
    }
    to {
      opacity: 1;
      transform: translate(20px, -50%) scale(1);
    }
  }
`;
document.head.appendChild(style);

// Initialize
init();
