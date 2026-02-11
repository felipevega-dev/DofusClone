/**
 * Panel.js - Reusable Panel/Container Component
 * Provides consistent panel styling across all scenes
 */

import type Phaser from 'phaser';
import { Theme } from '../../styles/theme.js';

interface PanelOptions {
    backgroundColor?: number;
    backgroundAlpha?: number;
    borderColor?: number;
    borderWidth?: number;
    borderRadius?: number;
    padding?: number;
    title?: string | null;
    titleColor?: string;
    titleSize?: string;
}

export class Panel {
    /**
     * Create a panel component
     * @param {Phaser.Scene} scene - The scene this panel belongs to
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {number} width - Panel width
     * @param {number} height - Panel height
     * @param {Object} options - Configuration options
     */
    scene: Phaser.Scene;
    x: number;
    y: number;
    width: number;
    height: number;
    options: Required<PanelOptions>;
    container: Phaser.GameObjects.Container | null;
    background: Phaser.GameObjects.Graphics | Phaser.GameObjects.Rectangle | null;
    titleText: Phaser.GameObjects.Text | null;
    contentContainer: Phaser.GameObjects.Container | null;

    constructor(scene: Phaser.Scene, x: number, y: number, width: number, height: number, options: PanelOptions = {}) {
        this.scene = scene;
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;

        // Default options
        this.options = {
            backgroundColor: options.backgroundColor || 0x232332,
            backgroundAlpha: options.backgroundAlpha !== undefined ? options.backgroundAlpha : 0.9,
            borderColor: options.borderColor || 0x444455,
            borderWidth: options.borderWidth || 2,
            borderRadius: options.borderRadius || 0,
            padding: options.padding || 20,
            title: options.title || null,
            titleColor: options.titleColor || '#ffffff',
            titleSize: options.titleSize || '20px',
            ...options
        };

        this.container = null;
        this.background = null;
        this.titleText = null;
        this.contentContainer = null;

        this.create();
    }

    create(): Phaser.GameObjects.Container {
        this.container = this.scene.add.container(this.x, this.y);

        // Create background
        if (this.options.borderRadius > 0) {
            // Use graphics for rounded corners
            this.background = this.scene.add.graphics();
            this.background.fillStyle(this.options.backgroundColor, this.options.backgroundAlpha);
            this.background.fillRoundedRect(0, 0, this.width, this.height, this.options.borderRadius);
            this.background.lineStyle(this.options.borderWidth, this.options.borderColor, 1);
            this.background.strokeRoundedRect(0, 0, this.width, this.height, this.options.borderRadius);
        } else {
            // Use rectangle for sharp corners
            this.background = this.scene.add.rectangle(
                this.width / 2,
                this.height / 2,
                this.width,
                this.height,
                this.options.backgroundColor,
                this.options.backgroundAlpha
            );
            this.background.setStrokeStyle(this.options.borderWidth, this.options.borderColor);
        }

        this.container.add(this.background);

        // Create title if provided
        if (this.options.title) {
            this.titleText = this.scene.add.text(
                this.width / 2,
                this.options.padding,
                this.options.title,
                {
                    fontSize: this.options.titleSize,
                    color: this.options.titleColor,
                    fontStyle: 'bold'
                }
            ).setOrigin(0.5, 0);

            this.container.add(this.titleText);
        }

        // Create content container
        const contentY = this.options.title ? this.options.padding * 2 + 20 : this.options.padding;
        this.contentContainer = this.scene.add.container(this.options.padding, contentY);
        this.container.add(this.contentContainer);

        return this.container;
    }

    addContent(gameObject: Phaser.GameObjects.GameObject): this {
        if (this.contentContainer) {
            this.contentContainer.add(gameObject);
        }
        return this;
    }

    setTitle(newTitle: string): this {
        if (this.titleText) {
            this.titleText.setText(newTitle);
        }
        return this;
    }

    setVisible(visible: boolean): this {
        this.container.setVisible(visible);
        return this;
    }

    destroy(): void {
        if (this.container) {
            this.container.destroy();
        }
    }
}
