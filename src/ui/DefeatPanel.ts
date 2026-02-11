/**
 * DefeatPanel.js - Pantalla de derrota
 */
import Phaser from 'phaser';
import { Theme } from '../styles/theme.js';

export class DefeatPanel extends Phaser.Scene {
    worldScene: any;
    data: any;

    constructor() {
        super({ key: 'DefeatPanel' });
    }

    init(data) {
        this.worldScene = data.worldScene;
        this.data = data; // { duration, rounds, enemies }
    }

    create() {
        // Fondo oscuro
        const bg = this.add.graphics();
        bg.fillStyle(0x000000, 0.85);
        bg.fillRect(0, 0, this.cameras.main.width, this.cameras.main.height);
        bg.setAlpha(0);

        this.tweens.add({
            targets: bg,
            alpha: 1,
            duration: 300
        });

        const centerX = this.cameras.main.width / 2;
        const centerY = this.cameras.main.height / 2;
        const panelWidth = 600;
        const panelHeight = 400;
        const panelX = centerX - panelWidth / 2;
        const panelY = centerY - panelHeight / 2;

        // === HEADER ===
        // Cinta de Derrota
        const ribbonY = panelY - 40;
        const ribbonGraphics = this.add.graphics();

        // Cuerpo cinta
        ribbonGraphics.fillStyle(Theme.hex(Theme.colors.buttonDanger), 1);
        ribbonGraphics.fillRect(panelX - 20, ribbonY, 300, 60);

        // Adornos cinta
        ribbonGraphics.fillStyle(0x8B0000, 1);
        ribbonGraphics.fillTriangle(
            panelX + 280, ribbonY,
            panelX + 280, ribbonY + 60,
            panelX + 310, ribbonY + 30
        );

        this.add.text(panelX + 20, ribbonY + 10, 'DERROTA', {
            fontSize: Theme.fonts.size.xl,
            fontFamily: Theme.fonts.title,
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        });

        // Contadores (Duración y Turnos)
        const durationSeconds = Math.floor((this.data.duration || 0) / 1000);
        const mins = Math.floor(durationSeconds / 60);
        const secs = durationSeconds % 60;
        const timeStr = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

        this.add.text(panelX + 350, ribbonY + 20, `⏱️ ${timeStr}  |  🔄 ${this.data.rounds || 1} turnos`, {
            fontSize: Theme.fonts.size.m,
            fontFamily: Theme.fonts.main,
            color: '#fff',
            fontStyle: 'bold'
        });

        // === PANEL PRINCIPAL ===
        const tableY = panelY + 40;

        // Fondo Panel
        const panelBg = this.add.graphics();
        panelBg.fillStyle(Theme.hex(Theme.colors.panelBg), 1);
        panelBg.fillRoundedRect(panelX, tableY, panelWidth, panelHeight - 80, 12);
        panelBg.lineStyle(4, Theme.hex(Theme.colors.border), 1);
        panelBg.strokeRoundedRect(panelX, tableY, panelWidth, panelHeight - 80, 12);

        // Mensaje de derrota
        const defeatMsg = this.add.text(centerX, tableY + 60,
            'Has sido derrotado en combate', {
            fontSize: Theme.fonts.size.l,
            fontFamily: Theme.fonts.title,
            color: Theme.colors.textPrimary,
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // Icono de calavera
        this.add.text(centerX, tableY + 120, '💀', {
            fontSize: '64px'
        }).setOrigin(0.5);

        // Información de enemigos
        const enemies = this.data.enemies || [];
        if (enemies.length > 0) {
            const enemyNames = enemies.map(e => e.name || 'Enemigo').join(', ');
            this.add.text(centerX, tableY + 200,
                `Derrotado por: ${enemyNames}`, {
                fontSize: Theme.fonts.size.m,
                fontFamily: Theme.fonts.main,
                color: Theme.colors.textSecondary,
                align: 'center',
                wordWrap: { width: panelWidth - 40 }
            }).setOrigin(0.5);
        }

        // === BOTÓN ===
        const btnY = panelY + panelHeight - 20;
        const okBtn = this.createButton(centerX, btnY, 'OK', Theme.colors.buttonPrimary);

        okBtn.on('pointerdown', () => this.close());

        // También permitir ESC o ENTER para cerrar
        this.input.keyboard.once('keydown-ESC', () => this.close());
        this.input.keyboard.once('keydown-ENTER', () => this.close());
    }

    createButton(x, y, text, colorHex) {
        const container = this.add.container(x, y);

        const bg = this.add.graphics();
        const drawBtn = (hover) => {
            bg.clear();
            bg.fillStyle(Theme.hex(colorHex), 1);
            bg.fillRoundedRect(-80, -20, 160, 40, 8);
            bg.lineStyle(2, Theme.hex(Theme.colors.border), 1);
            bg.strokeRoundedRect(-80, -20, 160, 40, 8);

            if (hover) {
                bg.lineStyle(2, 0xffffff, 0.5);
                bg.strokeRoundedRect(-78, -18, 156, 36, 6);
            }
        };
        drawBtn(false);

        const txt = this.add.text(0, 0, text, {
            fontSize: Theme.fonts.size.m,
            fontFamily: Theme.fonts.main,
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        container.add([bg, txt]);
        container.setSize(160, 40);
        container.setInteractive(new Phaser.Geom.Rectangle(-80, -20, 160, 40), Phaser.Geom.Rectangle.Contains);

        container.on('pointerover', () => {
            drawBtn(true);
            container.setScale(1.05);
        });
        container.on('pointerout', () => {
            drawBtn(false);
            container.setScale(1);
        });

        return container;
    }

    close() {
        this.scene.stop();
        if (this.worldScene) {
            this.worldScene.handleDefeatReturn();
        }
    }
}
