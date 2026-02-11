import Phaser from 'phaser';
import { Theme } from '../../styles/theme.js';

interface ButtonOptions {
    width?: number;
    height?: number;
    color?: string | number;
    hoverColor?: string | number;
    textColor?: string;
    fontSize?: string;
    fontFamily?: string;
    callback?: () => void;
    style?: string;
}

export class Button extends Phaser.GameObjects.Container {
    scene: Phaser.Scene;
    text: string;
    options: ButtonOptions;
    bg: Phaser.GameObjects.Graphics;
    label: Phaser.GameObjects.Text;
    container: this;

    constructor(scene: Phaser.Scene, x: number, y: number, text: string, callbackOrOptions?: (() => void) | ButtonOptions, options: ButtonOptions = {}) {
        super(scene, x, y);
        this.scene = scene;

        // Support both (scene, x, y, text, callback, options) and (scene, x, y, text, options)
        let callback;
        if (typeof callbackOrOptions === 'function') {
            callback = callbackOrOptions;
        } else if (callbackOrOptions && typeof callbackOrOptions === 'object') {
            options = callbackOrOptions;
            callback = options.callback || (() => {});
        } else {
            callback = () => {};
        }

        this.text = text;
        this.options = {
            width: 160,
            height: 40,
            color: Theme.colors.buttonPrimary,
            hoverColor: Theme.colors.buttonPrimaryHover,
            textColor: '#ffffff',
            fontSize: '14px',
            fontFamily: Theme.fonts.main,
            callback: callback,
            ...options
        };

        // Alias so callers can access button.container (Button IS a Container)
        this.container = this;

        this.bg = this.scene.add.graphics();
        this.label = this.scene.add.text(0, 0, this.text, {
            fontSize: this.options.fontSize,
            fontFamily: this.options.fontFamily,
            color: this.options.textColor,
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.add(this.bg);
        this.add(this.label);

        this.draw(false);

        this.setSize(this.options.width, this.options.height);
        this.setInteractive({ useHandCursor: true });

        this.on('pointerover', () => {
            this.draw(true);
            this.setScale(1.05);
        });

        this.on('pointerout', () => {
            this.draw(false);
            this.setScale(1);
        });

        this.on('pointerdown', () => {
            if (this.label) this.label.setY(2); // Simple press effect
        });

        this.on('pointerup', () => {
            if (this.label) this.label.setY(0);
            if (this.options && this.options.callback) this.options.callback();
        });

        this.scene.add.existing(this);
    }

    draw(isHover: boolean): void {
        this.bg.clear();

        const color = isHover ? Theme.hex(this.options.hoverColor) : Theme.hex(this.options.color);
        const w = this.options.width;
        const h = this.options.height;

        this.bg.fillStyle(color, 1);
        this.bg.fillRoundedRect(-w / 2, -h / 2, w, h, 8);

        this.bg.lineStyle(2, Theme.hex(Theme.colors.border), 1);
        this.bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 8);

        if (isHover) {
            this.bg.lineStyle(2, 0xffffff, 0.5);
            this.bg.strokeRoundedRect(-(w / 2) + 2, -(h / 2) + 2, w - 4, h - 4, 6);
        }
    }
}
