/**
 * Modal.js - Reusable Modal/Dialog Component
 * Provides consistent modal dialogs across all scenes
 */

import Phaser from 'phaser';
import { Theme } from '../../styles/theme.js';
import { Panel } from './Panel.js';
import { Button } from './Button.js';

interface ModalButtonConfig {
    text: string;
    style?: string;
    onClick?: () => void;
}

interface ModalOptions {
    title?: string;
    message?: string;
    width?: number;
    height?: number;
    buttons?: ModalButtonConfig[];
    closeOnBackdrop?: boolean;
    closeOnEsc?: boolean;
}

export class Modal {
    /**
     * Create a modal component
     * @param {Phaser.Scene} scene - The scene this modal belongs to
     * @param {Object} options - Configuration options
     */
    scene: Phaser.Scene;
    options: Required<ModalOptions>;
    container: Phaser.GameObjects.Container | null;
    backdrop: Phaser.GameObjects.Rectangle | null;
    panel: Panel | null;
    messageText: Phaser.GameObjects.Text | null;
    buttons: Button[];
    escKey: Phaser.Input.Keyboard.Key | null;

    constructor(scene: Phaser.Scene, options: ModalOptions = {}) {
        this.scene = scene;

        // Default options
        this.options = {
            title: options.title || 'Modal',
            message: options.message || '',
            width: options.width || 500,
            height: options.height || 250,
            buttons: options.buttons || [
                { text: 'OK', style: 'primary', onClick: () => this.close() }
            ],
            closeOnBackdrop: options.closeOnBackdrop !== undefined ? options.closeOnBackdrop : true,
            closeOnEsc: options.closeOnEsc !== undefined ? options.closeOnEsc : true,
            ...options
        };

        this.container = null;
        this.backdrop = null;
        this.panel = null;
        this.messageText = null;
        this.buttons = [];
        this.escKey = null;

        this.create();
    }

    create(): Phaser.GameObjects.Container {
        const { width: sceneWidth, height: sceneHeight } = this.scene.scale;

        this.container = this.scene.add.container(0, 0).setDepth(1000);

        // Create backdrop
        this.backdrop = this.scene.add.rectangle(
            0, 0,
            sceneWidth,
            sceneHeight,
            0x000000,
            0.7
        ).setOrigin(0).setInteractive();

        if (this.options.closeOnBackdrop) {
            this.backdrop.on('pointerdown', () => this.close());
        }

        this.container.add(this.backdrop);

        // Create panel
        const centerX = sceneWidth / 2;
        const centerY = sceneHeight / 2;

        this.panel = new Panel(
            this.scene,
            centerX - this.options.width / 2,
            centerY - this.options.height / 2,
            this.options.width,
            this.options.height,
            {
                title: this.options.title,
                backgroundColor: 0x2a2a35,
                borderColor: 0x444455,
                borderWidth: 2,
                borderRadius: 10
            }
        );

        this.container.add(this.panel.container);

        // Add message text
        this.messageText = this.scene.add.text(
            this.options.width / 2,
            60,
            this.options.message,
            {
                fontSize: '16px',
                color: '#ffffff',
                align: 'center',
                wordWrap: { width: this.options.width - 60 }
            }
        ).setOrigin(0.5, 0);

        this.panel.addContent(this.messageText);

        // Add buttons
        const buttonY = this.options.height - 80;
        const buttonSpacing = 20;
        const totalButtonWidth = this.options.buttons.length * 150 + (this.options.buttons.length - 1) * buttonSpacing;
        let startX = (this.options.width - totalButtonWidth) / 2;

        this.options.buttons.forEach((btnConfig, index) => {
            const button = new Button(
                this.scene,
                startX + index * (150 + buttonSpacing) + 75,
                buttonY,
                btnConfig.text,
                () => {
                    if (btnConfig.onClick) btnConfig.onClick();
                },
                {
                    width: 150,
                    height: 50,
                    style: btnConfig.style || 'secondary',
                    fontSize: '18px'
                }
            );

            this.panel.addContent(button.container);
            this.buttons.push(button);
        });

        // Setup ESC key
        if (this.options.closeOnEsc) {
            this.escKey = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
            this.escKey.on('down', () => this.close());
        }

        return this.container;
    }

    close(): void {
        if (this.escKey) {
            this.escKey.off('down');
        }

        this.buttons.forEach(btn => btn.destroy());
        this.panel.destroy();

        if (this.container) {
            this.container.destroy();
        }
    }

    static confirm(scene: Phaser.Scene, title: string, message: string, onConfirm: () => void, onCancel?: () => void): Modal {
        return new Modal(scene, {
            title,
            message,
            buttons: [
                {
                    text: 'Cancelar',
                    style: 'secondary',
                    onClick: () => {
                        if (onCancel) onCancel();
                    }
                },
                {
                    text: 'Confirmar',
                    style: 'danger',
                    onClick: () => {
                        if (onConfirm) onConfirm();
                    }
                }
            ]
        });
    }
}
