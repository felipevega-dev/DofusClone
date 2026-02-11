/**
 * PauseScene.js - Escena de pausa independiente
 * Se ejecuta en paralelo a WorldScene pero toma el control del input
 */

import Phaser from 'phaser';
import { firebaseService } from '../services/FirebaseService.js';
import { Theme } from '../styles/theme.js';

export class PauseScene extends Phaser.Scene {
    worldScene: Phaser.Scene | null;

    constructor() {
        super({ key: 'PauseScene' });
    }

    create() {
        const { width, height } = this.scale;

        // Recuperar referencia a la escena principal
        this.worldScene = this.scene.get('WorldScene');

        // Overlay oscuro con blur simulado (alpha más alto)
        const overlay = this.add.graphics();
        overlay.fillStyle(0x000000, 0.7);
        overlay.fillRect(0, 0, width, height);

        // Panel central
        const panelWidth = 400;
        const panelHeight = 450;
        const panelX = width / 2;
        const panelY = height / 2;

        const panel = this.add.container(panelX, panelY);

        // Fondo del panel
        const bg = this.add.graphics();
        bg.fillStyle(Theme.hex(Theme.colors.panelBg), 1);
        bg.fillRoundedRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 16);

        // Borde madera
        bg.lineStyle(4, Theme.hex(Theme.colors.border), 1);
        bg.strokeRoundedRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 16);

        // Sombra
        bg.fillStyle(0x000000, 0.5);
        // No easy shadow in graphics, handled by separate graphic usually or omitted for clean look

        panel.add(bg);

        // Header decorativo
        const header = this.add.graphics();
        header.fillStyle(Theme.hex(Theme.colors.border), 1);
        header.fillRoundedRect(-120, -panelHeight / 2 - 20, 240, 50, 8);
        panel.add(header);

        // Título estilizado
        const title = this.add.text(0, -panelHeight / 2 + 5, 'PAUSA', {
            fontSize: Theme.fonts.size.xl,
            fontFamily: Theme.fonts.title,
            fontStyle: 'bold',
            color: Theme.colors.panelBg
        }).setOrigin(0.5);
        panel.add(title);

        // Botones
        const startY = -60;
        const spacing = 70;

        this.createMenuButton(panel, 0, startY, 'CONTINUAR', () => {
            this.resumeGame();
        });

        this.createMenuButton(panel, 0, startY + spacing, 'PERSONAJES', () => {
            this.goToCharacterSelection();
        });

        this.createMenuButton(panel, 0, startY + spacing * 2, 'OPCIONES', () => {
            this.scene.pause(); // Pausar PauseScene
            this.scene.launch('OptionsScene', { worldScene: this.worldScene });
        });

        this.createMenuButton(panel, 0, startY + spacing * 3, 'SALIR', () => {
            this.returnToMenu();
        }, Theme.colors.buttonDanger);

        // Instrucción
        this.add.text(width / 2, panelY + panelHeight / 2 - 40, 'Presiona ESC para volver', {
            fontSize: Theme.fonts.size.s,
            fontFamily: Theme.fonts.main,
            color: Theme.colors.textSecondary
        }).setOrigin(0.5);

        // Tecla ESC para reanudar
        this.input.keyboard.on('keydown-ESC', () => {
            this.resumeGame();
        });
    }

    resumeGame() {
        this.scene.resume('WorldScene');
        this.scene.stop();
    }

    goToCharacterSelection() {
        // Limpiar auto-login para permitir elegir otro
        localStorage.removeItem('tactical_rpg_last_char_id');

        // Detener WorldScene y UI relacionada
        this.scene.stop('WorldScene');
        this.scene.stop('GameHUD');
        this.scene.stop('CombatUI');

        // Ir a selección
        this.scene.start('CharacterSelectionScene');
    }

    returnToMenu() {
        localStorage.removeItem('tactical_rpg_last_char_id');
        this.scene.stop('WorldScene');
        this.scene.stop('GameHUD');
        this.scene.stop('CombatUI');
        this.scene.start('MainMenu');
    }

    createMenuButton(container, x, y, text, callback, colorOverride = null) {
        const width = 280;
        const height = 50;

        const btn = this.add.container(x, y);

        // Fondo botón
        const bg = this.add.graphics();
        const drawBtn = (hover) => {
            bg.clear();
            const color = colorOverride ? colorOverride : (hover ? Theme.colors.buttonPrimaryHover : Theme.colors.buttonPrimary);
            bg.fillStyle(Theme.hex(color), 1);
            bg.fillRoundedRect(-width / 2, -height / 2, width, height, 8);

            // Borde
            bg.lineStyle(2, Theme.hex(Theme.colors.border), 1);
            bg.strokeRoundedRect(-width / 2, -height / 2, width, height, 8);

            if (hover) {
                bg.lineStyle(2, 0xffffff, 0.5);
                bg.strokeRoundedRect(-width / 2 + 2, -height / 2 + 2, width - 4, height - 4, 6);
            }
        };
        drawBtn(false);
        btn.add(bg);

        // Texto
        const labelText = this.add.text(0, 0, text, {
            fontSize: Theme.fonts.size.l,
            fontFamily: Theme.fonts.main,
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);
        btn.add(labelText);

        // Zona interactiva
        const zone = this.add.zone(0, 0, width, height)
            .setInteractive({ useHandCursor: true });
        btn.add(zone);

        zone.on('pointerover', () => {
            drawBtn(true);
            this.tweens.add({ targets: btn, scaleX: 1.05, scaleY: 1.05, duration: 100 });
        });

        zone.on('pointerout', () => {
            drawBtn(false);
            this.tweens.add({ targets: btn, scaleX: 1, scaleY: 1, duration: 100 });
        });

        zone.on('pointerdown', callback);

        container.add(btn);
    }

    showFeedback(text, color) {
        // ... (Podría usarse, pero simplificado por ahora)
    }
}

