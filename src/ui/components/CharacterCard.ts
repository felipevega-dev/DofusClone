/**
 * CharacterCard.js - Reusable Character List Item Component
 * Displays character information in a consistent card format
 */

import type Phaser from 'phaser';
import type { CharacterData } from '../../types/index.js';
import { Theme } from '../../styles/theme.js';

interface CharacterCardOptions {
    height?: number;
    selected?: boolean;
    showDeleteButton?: boolean;
}

export class CharacterCard {
    /**
     * Create a character card component
     * @param {Phaser.Scene} scene - The scene this card belongs to
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {number} width - Card width
     * @param {Object} character - Character data
     * @param {Function} onSelect - Selection callback
     * @param {Function} onDelete - Delete callback (optional)
     * @param {Object} options - Configuration options
     */
    scene: Phaser.Scene;
    x: number;
    y: number;
    width: number;
    character: CharacterData;
    onSelect: ((character: CharacterData) => void) | null;
    onDelete: ((character: CharacterData) => void) | null;
    options: Required<CharacterCardOptions>;
    container: Phaser.GameObjects.Container | null;
    background: Phaser.GameObjects.Rectangle | null;
    isSelected: boolean;

    constructor(scene: Phaser.Scene, x: number, y: number, width: number, character: CharacterData, onSelect: ((character: CharacterData) => void) | null, onDelete: ((character: CharacterData) => void) | null = null, options: CharacterCardOptions = {}) {
        this.scene = scene;
        this.x = x;
        this.y = y;
        this.width = width;
        this.character = character;
        this.onSelect = onSelect;
        this.onDelete = onDelete;

        // Default options
        this.options = {
            height: options.height || 60,
            selected: options.selected || false,
            showDeleteButton: options.showDeleteButton !== undefined ? options.showDeleteButton : true,
            ...options
        };

        this.container = null;
        this.background = null;
        this.isSelected = this.options.selected;

        this.create();
    }

    create(): Phaser.GameObjects.Container {
        this.container = this.scene.add.container(this.x, this.y);

        // Create background
        this.background = this.scene.add.rectangle(
            0, 0,
            this.width,
            this.options.height,
            this.isSelected ? 0x3a3a4a : 0x2a2a35,
            0.9
        ).setOrigin(0).setInteractive({ useHandCursor: true });

        this.background.setStrokeStyle(
            this.isSelected ? 3 : 1,
            this.isSelected ? 0xffd700 : 0x444455
        );

        this.container.add(this.background);

        // Character name
        const nameText = this.scene.add.text(
            15,
            this.options.height / 2,
            this.character.name,
            {
                fontSize: '18px',
                color: this.isSelected ? '#ffd700' : '#ffffff',
                fontStyle: 'bold'
            }
        ).setOrigin(0, 0.5);

        this.container.add(nameText);

        // Character class
        const classText = this.scene.add.text(
            this.width / 2,
            this.options.height / 2,
            this.character.class || (this.character as any).race || 'Unknown',
            {
                fontSize: '14px',
                color: '#aaaaaa'
            }
        ).setOrigin(0.5, 0.5);

        this.container.add(classText);

        // Character level
        const levelText = this.scene.add.text(
            this.width - 80,
            this.options.height / 2,
            `${this.character.level}`,
            {
                fontSize: '16px',
                color: '#ffffff'
            }
        ).setOrigin(1, 0.5);

        this.container.add(levelText);

        // Delete button (if enabled and callback provided)
        if (this.options.showDeleteButton && this.onDelete) {
            const deleteBtn = this.scene.add.text(
                this.width - 15,
                this.options.height / 2,
                '🗑️',
                {
                    fontSize: '16px'
                }
            ).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });

            deleteBtn.on('pointerover', () => deleteBtn.setScale(1.2));
            deleteBtn.on('pointerout', () => deleteBtn.setScale(1));
            deleteBtn.on('pointerdown', (pointer) => {
                pointer.stopPropagation();
                if (this.onDelete) this.onDelete(this.character);
            });

            this.container.add(deleteBtn);
        }

        // Setup interactions
        this.background.on('pointerover', () => {
            if (!this.isSelected) {
                this.background.setFillStyle(0x3a3a4a, 0.9);
            }
        });

        this.background.on('pointerout', () => {
            if (!this.isSelected) {
                this.background.setFillStyle(0x2a2a35, 0.9);
            }
        });

        this.background.on('pointerdown', () => {
            if (this.onSelect) {
                this.onSelect(this.character);
            }
        });

        return this.container;
    }

    setSelected(selected: boolean): void {
        this.isSelected = selected;

        this.background.setFillStyle(selected ? 0x3a3a4a : 0x2a2a35, 0.9);
        this.background.setStrokeStyle(
            selected ? 3 : 1,
            selected ? 0xffd700 : 0x444455
        );

        // Update name color
        const nameText = this.container.list[1] as Phaser.GameObjects.Text; // Second element is name text
        if (nameText) {
            nameText.setColor(selected ? '#ffd700' : '#ffffff');
        }
    }

    destroy(): void {
        if (this.container) {
            this.container.destroy();
        }
    }
}
