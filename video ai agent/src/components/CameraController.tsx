/**
 * Camera Controller - Handles zoom and pan with smooth easing
 */

import React from 'react';
import {
    useCurrentFrame,
    useVideoConfig,
    interpolate,
    Easing
} from 'remotion';
import { CameraMotion, CameraAnchor } from '../types/video-plan';

interface CameraControllerProps {
    camera: CameraMotion;
    children: React.ReactNode;
    containerWidth: number;
    containerHeight: number;
}

export const CameraController: React.FC<CameraControllerProps> = ({
    camera,
    children,
    containerWidth,
    containerHeight
}) => {
    const frame = useCurrentFrame();
    const { durationInFrames } = useVideoConfig();

    // Calculate current camera value with smooth easing
    const progress = interpolate(
        frame,
        [0, durationInFrames],
        [0, 1],
        {
            easing: Easing.bezier(0.4, 0, 0.2, 1) // Smooth cinematic easing
        }
    );

    const currentValue = interpolate(
        progress,
        [0, 1],
        [camera.from, camera.to]
    );

    // Get transform origin based on anchor
    const getTransformOrigin = (anchor: CameraAnchor): string => {
        switch (anchor) {
            case 'top': return 'center top';
            case 'bottom': return 'center bottom';
            case 'left': return 'left center';
            case 'right': return 'right center';
            case 'center':
            default: return 'center center';
        }
    };

    let transform = '';

    if (camera.type === 'zoom') {
        transform = `scale(${currentValue})`;
    } else if (camera.type === 'pan') {
        // Pan is a percentage-based translation
        const panAmount = (currentValue - camera.from) * 100;

        // Determine pan direction from anchor
        if (camera.anchor === 'left' || camera.anchor === 'right') {
            transform = `translateX(${camera.anchor === 'left' ? -panAmount : panAmount}px)`;
        } else {
            transform = `translateY(${camera.anchor === 'top' ? -panAmount : panAmount}px)`;
        }
    }

    return (
        <div
            style={{
                width: containerWidth,
                height: containerHeight,
                overflow: 'hidden',
                position: 'relative'
            }}
        >
            <div
                style={{
                    width: '100%',
                    height: '100%',
                    transform,
                    transformOrigin: getTransformOrigin(camera.anchor),
                    willChange: 'transform'
                }}
            >
                {children}
            </div>
        </div>
    );
};

export default CameraController;
