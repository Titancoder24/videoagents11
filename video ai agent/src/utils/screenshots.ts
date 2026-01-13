/**
 * Screenshot Utilities - Load, analyze, and prepare screenshots
 */

import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { Screenshot } from '../types/video-plan';

/**
 * Load a screenshot from file
 */
export async function loadScreenshot(
    filePath: string,
    index: number
): Promise<Screenshot> {
    const absolutePath = path.resolve(filePath);

    if (!fs.existsSync(absolutePath)) {
        throw new Error(`Screenshot not found: ${absolutePath}`);
    }

    // Get image metadata
    const metadata = await sharp(absolutePath).metadata();

    if (!metadata.width || !metadata.height) {
        throw new Error(`Could not read dimensions for: ${absolutePath}`);
    }

    // Read and encode as base64
    const buffer = await sharp(absolutePath)
        .jpeg({ quality: 90 }) // Convert to JPEG for consistency
        .toBuffer();

    const base64 = buffer.toString('base64');

    // Attempt to detect screenshot type
    const type = await detectScreenshotType(absolutePath);

    return {
        index,
        width: metadata.width,
        height: metadata.height,
        data: `data:image/jpeg;base64,${base64}`,
        type
    };
}

/**
 * Load multiple screenshots from a directory or file list
 */
export async function loadScreenshots(
    input: string | string[]
): Promise<Screenshot[]> {
    const files: string[] = [];

    if (typeof input === 'string') {
        // If it's a directory, get all images
        if (fs.statSync(input).isDirectory()) {
            const dirContent = fs.readdirSync(input);
            const imageFiles = dirContent
                .filter(f => /\.(png|jpg|jpeg|webp)$/i.test(f))
                .sort() // Alphabetical order
                .map(f => path.join(input, f));
            files.push(...imageFiles);
        } else {
            files.push(input);
        }
    } else {
        files.push(...input);
    }

    if (files.length === 0) {
        throw new Error('No screenshots found');
    }

    if (files.length > 6) {
        console.warn(`Found ${files.length} screenshots, using first 6`);
        files.length = 6;
    }

    const screenshots = await Promise.all(
        files.map((file, index) => loadScreenshot(file, index))
    );

    console.log(`📷 Loaded ${screenshots.length} screenshot(s)`);

    return screenshots;
}

/**
 * Simple heuristic to detect if a screenshot is a landing page or dashboard
 */
async function detectScreenshotType(
    filePath: string
): Promise<'landing' | 'dashboard' | 'unknown'> {
    const filename = path.basename(filePath).toLowerCase();

    // Check filename hints
    if (filename.includes('landing') || filename.includes('hero') || filename.includes('home')) {
        return 'landing';
    }
    if (filename.includes('dashboard') || filename.includes('app') || filename.includes('panel')) {
        return 'dashboard';
    }

    // Could add more sophisticated detection here using image analysis
    // For now, return unknown and let the AI decide
    return 'unknown';
}

/**
 * Save screenshot to static files for Remotion
 */
export async function prepareScreenshotsForRemotion(
    screenshots: Screenshot[],
    outputDir: string
): Promise<string[]> {
    const publicDir = path.join(outputDir, 'public');

    if (!fs.existsSync(publicDir)) {
        fs.mkdirSync(publicDir, { recursive: true });
    }

    const paths: string[] = [];

    for (const screenshot of screenshots) {
        const filename = `screenshot-${screenshot.index}.jpg`;
        const outputPath = path.join(publicDir, filename);

        // Decode base64 and save
        const base64Data = screenshot.data.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');

        await sharp(buffer)
            .jpeg({ quality: 95 })
            .toFile(outputPath);

        // Return path relative to public dir for Remotion's staticFile
        paths.push(filename);
    }

    return paths;
}

export default {
    loadScreenshot,
    loadScreenshots,
    prepareScreenshotsForRemotion
};
