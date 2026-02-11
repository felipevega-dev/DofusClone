import Phaser from 'phaser';
import { firebaseService } from '../services/FirebaseService.js';
import { gameData } from '../core/GameState.js';
import { Panel } from '../ui/components/Panel.js';
import { Button } from '../ui/components/Button.js';
import { CharacterCard } from '../ui/components/CharacterCard.js';
import { Modal } from '../ui/components/Modal.js';

export class CharacterSelectionScene extends Phaser.Scene {
    characters: any[];
    selectedIndex: number;
    leftPanel: Phaser.GameObjects.Container;
    rightPanel: Phaser.GameObjects.Container;
    charListContainer: Phaser.GameObjects.Container;
    previewContainer: Phaser.GameObjects.Container;
    previewContents: {
        name: Phaser.GameObjects.Text | null;
        level: Phaser.GameObjects.Text | null;
        sprite: Phaser.GameObjects.GameObject | null;
        playBtn: any;
    };
    bgGraphics: Phaser.GameObjects.Graphics | null;
    bgTime: number;

    constructor() {
        super({ key: 'CharacterSelectionScene' });
        this.characters = [];
        this.selectedIndex = -1;
    }

    create() {
        // --- Animated Background ---
        this.createAnimatedBackground();

        // --- Layout Containers ---
        this.leftPanel = this.add.container(20, 20);
        this.rightPanel = this.add.container(this.scale.width * 0.4, 20);

        // --- Left Panel (Character List) ---
        this.createLeftPanel();

        // --- Right Panel (Preview) ---
        this.createRightPanel();

        // --- Load Data ---
        this.loadCharacters();
    }

    createAnimatedBackground() {
        const { width, height } = this.scale;

        // Base dark background
        this.add.rectangle(0, 0, width, height, 0x0a0a15).setOrigin(0);

        // Create animated gradient using graphics
        this.bgGraphics = this.add.graphics();
        this.bgTime = 0;

        // Semi-transparent overlay to ensure UI readability
        this.add.rectangle(0, 0, width, height, 0x000000, 0.3).setOrigin(0);
    }

    update(time, delta) {
        if (!this.bgGraphics) return;

        this.bgTime += delta * 0.0005;
        const { width, height } = this.scale;

        this.bgGraphics.clear();

        // Create moving rainbow gradient using overlapping circles
        const colors = [0xff00ff, 0x00ffff, 0xff00aa, 0x00aaff, 0xaa00ff];

        for (let i = 0; i < colors.length; i++) {
            const offset = this.bgTime + i * 0.5;
            const x = Math.sin(offset) * 200 + width / 2;
            const y = Math.cos(offset * 0.7) * 150 + height / 2;

            // Draw multiple circles with decreasing alpha for gradient effect
            for (let r = 300; r > 0; r -= 50) {
                const alpha = (1 - r / 300) * 0.08;
                this.bgGraphics.fillStyle(colors[i], alpha);
                this.bgGraphics.fillCircle(x, y, r);
            }
        }
    }

    createLeftPanel() {
        // Panel Background
        const panelWidth = 350;
        const panelHeight = this.scale.height - 40;
        const bg = this.add.rectangle(0, 0, panelWidth, panelHeight, 0x232332, 0.9)
            .setOrigin(0)
            .setStrokeStyle(1, 0x444455);
        this.leftPanel.add(bg);

        // Header: Server
        const serverHeader = this.add.container(0, 20);
        const serverLabel = this.add.text(panelWidth / 2, 0, 'MIS PERSONAJES EN EL SERVIDOR', {
            fontSize: '12px',
            color: '#8888aa',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        const serverName = this.add.text(panelWidth / 2, 25, 'BRIAL', {
            fontSize: '22px',
            color: '#ffd700', // Gold
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // Create Dropdown mock
        const serverBtn = this.add.rectangle(panelWidth / 2, 60, 200, 30, 0x333344)
            .setStrokeStyle(1, 0x555566);
        const serverBtnText = this.add.text(panelWidth / 2, 60, 'CAMBIAR DE SERVIDOR', {
            fontSize: '12px', color: '#ffffff'
        }).setOrigin(0.5);

        serverHeader.add([serverLabel, serverName, serverBtn, serverBtnText]);
        this.leftPanel.add(serverHeader);

        // List Header (Table Columns)
        const listHeaderY = 120;
        const col1 = this.add.text(20, listHeaderY, 'Nombre de personaje', { fontSize: '12px', color: '#666677' });
        const col2 = this.add.text(200, listHeaderY, 'Clase', { fontSize: '12px', color: '#666677' });
        const col3 = this.add.text(280, listHeaderY, 'Nivel', { fontSize: '12px', color: '#666677' });
        this.leftPanel.add([col1, col2, col3]);

        // Character List Container
        this.charListContainer = this.add.container(0, 150);
        this.leftPanel.add(this.charListContainer);

        // Footer: Create Character
        const createBtnY = panelHeight - 60;
        const createBtn = new Button(
            this,
            panelWidth / 2,
            createBtnY,
            'CREAR UN PERSONAJE',
            () => this.scene.start('CharacterCreationScene'),
            {
                width: 280,
                height: 45,
                style: 'secondary',
                fontSize: '16px'
            }
        );

        this.leftPanel.add(createBtn.container);
    }

    createRightPanel() {
        // Right area takes remaining space
        const width = this.scale.width - (this.scale.width * 0.4) - 40;
        const height = this.scale.height - 40;

        this.previewContainer = this.add.container(0, 0);
        this.rightPanel.add(this.previewContainer);

        // We'll update this content when a character is selected
        this.previewContents = {
            name: null,
            level: null,
            sprite: null,
            playBtn: null
        };
    }

    async loadCharacters() {
        try {
            this.characters = await firebaseService.getCharacters();

            // Render list
            this.updateCharacterList();

            // Auto-select first
            if (this.characters.length > 0) {
                this.selectCharacter(0);
            }
        } catch (error) {
            console.error(error);
        }
    }

    updateCharacterList() {
        this.charListContainer.removeAll(true);

        let y = 0;
        this.characters.forEach((char, index) => {
            const isSelected = index === this.selectedIndex;
            const panelWidth = 350;

            const card = new CharacterCard(
                this,
                0,
                y,
                panelWidth - 20,
                char,
                () => this.selectCharacter(index),
                (character) => this.showDeleteConfirmation(character),
                {
                    selected: isSelected,
                    showDeleteButton: true
                }
            );

            this.charListContainer.add(card.container);

            y += 60;
        });
    }

    selectCharacter(index) {
        if (index < 0 || index >= this.characters.length) return;

        this.selectedIndex = index;
        const char = this.characters[index];

        // Refresh List (to update selection highlight)
        this.updateCharacterList();

        // Update Preview
        this.updatePreview(char);
    }

    updatePreview(char) {
        this.previewContainer.removeAll(true);
        const w = this.scale.width - (this.scale.width * 0.4);
        const h = this.scale.height;

        // --- Character Name & Level Box ---
        const nameBoxY = 100;
        const nameBox = this.add.container(w / 2, nameBoxY);

        const nameBg = this.add.rectangle(0, 0, 300, 60, 0x1f1f28, 0.9)
            .setStrokeStyle(1, 0x444455, 1)
            .setOrigin(0.5);

        const nameText = this.add.text(0, -10, char.name, {
            fontSize: '28px', color: '#ffffff', fontStyle: 'bold'
        }).setOrigin(0.5);

        const levelText = this.add.text(0, 18, `NIV. ${char.level}`, {
            fontSize: '14px', color: '#aaaaaa'
        }).setOrigin(0.5);

        nameBox.add([nameBg, nameText, levelText]);
        this.previewContainer.add(nameBox);

        // --- Large Character Sprite ---
        const spriteY = h / 2;

        // Platform shadow
        const platform = this.add.ellipse(w / 2, spriteY + 120, 300, 100, 0x000000, 0.3);
        this.previewContainer.add(platform);

        // Try to load actual character sprite
        const spriteKey = this.getCharacterSpriteKey(char.class || char.race);
        let charSprite;

        if (this.textures.exists(spriteKey)) {
            charSprite = this.add.sprite(w / 2, spriteY, spriteKey);
            charSprite.setScale(3); // Make it bigger for preview

            // Add idle animation if available
            if (this.anims.exists(`${spriteKey}_idle`)) {
                charSprite.play(`${spriteKey}_idle`);
            }

            // Add glow effect
            charSprite.setTint(0xffffff);
            charSprite.preFX.addGlow(0x00ffff, 4, 0, false, 0.1, 10);

            // Floating animation
            this.tweens.add({
                targets: charSprite,
                y: spriteY - 10,
                duration: 2000,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        } else {
            // Fallback: Create a stylized character representation
            charSprite = this.createFallbackCharacter(w / 2, spriteY, char.class || char.race);
        }

        this.previewContainer.add(charSprite);

        // --- JUGAR Button ---
        const playBtnY = h - 100;

        const playBtn = new Button(
            this,
            w / 2,
            playBtnY,
            'JUGAR',
            () => {
                gameData.selectedCharacter = char;

                // Guardar para Auto-Login
                localStorage.setItem('tactical_rpg_last_char_id', char.id);

                this.scene.start('WorldScene');
            },
            {
                width: 220,
                height: 60,
                style: 'primary',
                fontSize: '28px'
            }
        );

        this.previewContainer.add(playBtn.container);
    }

    showDeleteConfirmation(char) {
        Modal.confirm(
            this,
            'Borrar este personaje',
            `¿Seguro que quieres eliminar a ${char.name}?\n\nAtención, si borras este personaje, perderás los objetos\nque tenga en su inventario y sus kamas.`,
            async () => {
                // On confirm - delete character
                const result = await firebaseService.deleteCharacter(char.id);
                if (result.success) {
                    this.loadCharacters(); // Reload list
                    this.previewContainer.removeAll(true); // Clear preview
                } else {
                    console.error('Delete failed');
                }
            },
            () => {
                // On cancel - do nothing
            }
        );
    }

    getCharacterSpriteKey(className) {
        // Map class names to sprite keys
        const spriteMap = {
            'Warrior': 'warrior',
            'Mage': 'mage',
            'Archer': 'archer',
            'Healer': 'healer',
            'Summoner': 'summoner'
        };
        return spriteMap[className] || 'warrior';
    }

    createFallbackCharacter(x, y, className) {
        // Create a stylized character representation when sprite is not available
        const container = this.add.container(x, y);

        // Class-based colors
        const colorMap = {
            'Warrior': 0xff4444,
            'Mage': 0x4444ff,
            'Archer': 0x44ff44,
            'Healer': 0xffff44,
            'Summoner': 0xff44ff
        };
        const color = colorMap[className] || 0xffffff;

        // Create a simple character silhouette
        const body = this.add.ellipse(0, 0, 60, 80, color, 0.8);
        const head = this.add.circle(0, -50, 30, color, 0.9);

        // Add glow effect
        const glow = this.add.circle(0, -20, 80, color, 0.2);

        // Class name text
        const text = this.add.text(0, 60, className, {
            fontSize: '24px',
            color: '#ffffff',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        container.add([glow, body, head, text]);

        // Floating animation
        this.tweens.add({
            targets: container,
            y: y - 10,
            duration: 2000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        return container;
    }
}
