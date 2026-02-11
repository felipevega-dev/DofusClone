/**
 * CameraController
 * Manages camera positioning, zoom, and transitions
 */
import type Phaser from 'phaser';
export class CameraController {
    scene: any;
    camera: Phaser.Cameras.Scene2D.Camera;

    constructor(scene) {
        this.scene = scene;
        this.camera = scene.cameras.main;
    }

    /**
     * Center camera on the exploration map
     */
    centerCameraOnMap() {
        const zoom = 1.6;
        this.camera.setZoom(zoom);

        if (this.scene.map) {
            // Calculate geometric center of map
            const centerX = this.scene.map.gridWidth / 2;
            const centerY = this.scene.map.gridHeight / 2;
            const { x, y } = this.scene.map.cartesianToIsometric(centerX, centerY);

            // Center camera exactly on calculated point
            this.camera.centerOn(x, y);
        } else {
            this.camera.centerOn(0, 0);
        }
    }

    /**
     * Center camera on combat arena with smooth transition
     */
    centerCameraOnArena() {
        // Arena is 12x12
        this.camera.zoomTo(1.4, 1000, 'Power2');

        if (this.scene.map) {
            // Calculate geometric center of map
            const centerX = this.scene.map.gridWidth / 2;
            const centerY = this.scene.map.gridHeight / 2;
            const { x, y } = this.scene.map.cartesianToIsometric(centerX, centerY);

            // Smooth pan transition
            this.camera.pan(x, y, 1000, 'Power2');
        }
    }

    /**
     * Smooth pan to specific position
     * @param {Number} x - Target X position
     * @param {Number} y - Target Y position
     * @param {Number} duration - Duration in ms
     * @param {String} ease - Easing function
     */
    smoothPanTo(x, y, duration = 1000, ease = 'Power2') {
        this.camera.pan(x, y, duration, ease);
    }

    /**
     * Set zoom level with optional transition
     * @param {Number} level - Zoom level
     * @param {Number} duration - Duration in ms (0 for instant)
     * @param {String} ease - Easing function
     */
    setZoom(level, duration = 0, ease = 'Linear') {
        if (duration > 0) {
            this.camera.zoomTo(level, duration, ease);
        } else {
            this.camera.setZoom(level);
        }
    }

    /**
     * Fade out camera
     * @param {Number} duration - Duration in ms
     * @returns {Promise} Resolves when fade completes
     */
    fadeOut(duration = 300) {
        return new Promise(resolve => {
            this.camera.fadeOut(duration);
            this.camera.once('camerafadeoutcomplete', resolve);
        });
    }

    /**
     * Fade in camera
     * @param {Number} duration - Duration in ms
     * @returns {Promise} Resolves when fade completes
     */
    fadeIn(duration = 300) {
        return new Promise(resolve => {
            this.camera.fadeIn(duration);
            this.camera.once('camerafadein complete', resolve);
        });
    }

    /**
     * Handle window resize
     * @param {Object} gameSize - New game size
     */
    handleResize(gameSize) {
        const { width, height } = gameSize;
        this.camera.setViewport(0, 0, width, height);
        if (this.scene.isContinuousWorld && this.scene.enableExplorationCameraFollow) {
            this.scene.enableExplorationCameraFollow();
            return;
        }
        this.centerCameraOnMap();
    }
}
