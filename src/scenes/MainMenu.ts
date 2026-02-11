/**
 * MainMenu.js - Escena de menú principal
 * Pantalla inicial con opciones de juego
 */

import Phaser from 'phaser';
import { Theme } from '../styles/theme.js';

export class MainMenu extends Phaser.Scene {
    constructor() {
        super({ key: 'MainMenu' });
    }

    create() {
        const { width, height } = this.scale;

        // Fondo con gradiente usando colores del tema
        const bg = this.add.graphics();
        bg.fillGradientStyle(
            Theme.hex(Theme.colors.background), Theme.hex(Theme.colors.background),
            0x2d2d44, 0x2d2d44, 1
        );
        bg.fillRect(0, 0, width, height);

        // Patrón decorativo isométrico
        this.createBackgroundPattern();

        // Título del juego
        const title = this.add.text(width / 2, 150, '⚔️ TACTICAL RPG', {
            fontSize: '52px',
            fontFamily: Theme.fonts.title,
            fontStyle: 'bold',
            color: Theme.colors.panelBg,
            stroke: Theme.colors.border,
            strokeThickness: 6,
            shadow: { offsetX: 2, offsetY: 2, color: '#000', blur: 4, fill: true }
        }).setOrigin(0.5);

        // Subtítulo
        const subtitle = this.add.text(width / 2, 210, 'Isometric Combat Adventure', {
            fontSize: '18px',
            fontFamily: Theme.fonts.main,
            color: Theme.colors.borderLight,
            fontStyle: 'italic'
        }).setOrigin(0.5);

        // Animación del título
        this.tweens.add({
            targets: title,
            y: 145,
            duration: 1500,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // Botones de menú
        const buttonY = 350;
        const buttonSpacing = 70;

        this.createButton(width / 2, buttonY, '🎮  JUGAR', () => {
            this.startGame();
        });

        this.createButton(width / 2, buttonY + buttonSpacing, '⚙️  OPCIONES', () => {
            this.showOptions();
        });

        this.createButton(width / 2, buttonY + buttonSpacing * 2, '📖  CONTROLES', () => {
            this.showControls();
        });

        // Versión
        this.add.text(width - 20, height - 20, 'v0.12', {
            fontSize: Theme.fonts.size.s,
            fontFamily: Theme.fonts.main,
            color: '#666'
        }).setOrigin(1, 1);

        // Credits
        this.add.text(20, height - 20, '🎮 Made with Phaser 3', {
            fontSize: Theme.fonts.size.s,
            fontFamily: Theme.fonts.main,
            color: '#666'
        }).setOrigin(0, 1);
    }

    /**
     * Crea patrón de fondo decorativo
     */
    createBackgroundPattern() {
        const { width, height } = this.scale;

        const pattern = this.add.graphics();
        pattern.setAlpha(0.15); // Un poco más visible

        // Grid isométrico decorativo
        for (let x = -100; x < width + 100; x += 60) {
            for (let y = -100; y < height + 100; y += 30) {
                const offsetX = (Math.floor(y / 30) % 2) * 30;
                pattern.lineStyle(1, Theme.hex(Theme.colors.borderLight), 0.3);

                // Rombo
                pattern.beginPath();
                pattern.moveTo(x + offsetX, y - 15);
                pattern.lineTo(x + offsetX + 30, y);
                pattern.lineTo(x + offsetX, y + 15);
                pattern.lineTo(x + offsetX - 30, y);
                pattern.closePath();
                pattern.strokePath();
            }
        }

        // Partículas flotantes con colores del tema
        for (let i = 0; i < 25; i++) {
            const px = Phaser.Math.Between(0, width);
            const py = Phaser.Math.Between(0, height);
            const color = Math.random() > 0.5 ? Theme.colors.magic : Theme.colors.textHighlight;

            const particle = this.add.circle(px, py, Phaser.Math.Between(2, 4), Theme.hex(color), 0.4);

            this.tweens.add({
                targets: particle,
                y: py - 60,
                alpha: 0,
                duration: Phaser.Math.Between(3000, 6000),
                repeat: -1,
                delay: Phaser.Math.Between(0, 2000)
            });
        }
    }

    /**
     * Crea un botón del menú
     */
    createButton(x, y, text, callback) {
        const buttonWidth = 280;
        const buttonHeight = 55;

        // Contenedor
        const container = this.add.container(x, y);

        // Fondo del botón (estilo madera/primary)
        const bg = this.add.graphics();

        const drawButton = (isHover, isDown) => {
            bg.clear();

            // Colores base
            const colorTop = Theme.hex(isHover ? '#ffa726' : Theme.colors.buttonPrimary);
            const colorBot = Theme.hex(isHover ? '#ef6c00' : '#f57c00');
            const borderColor = Theme.hex(Theme.colors.border);

            // Sombra/Borde inferior 3D
            const offsetY = isDown ? 2 : 4;

            // Sombra
            bg.fillStyle(0x000000, 0.3);
            bg.fillRoundedRect(-buttonWidth / 2, -buttonHeight / 2 + 5, buttonWidth, buttonHeight, 10);

            // Borde 3D
            bg.fillStyle(Theme.hex('#e65100'), 1);
            bg.fillRoundedRect(-buttonWidth / 2, -buttonHeight / 2 + offsetY, buttonWidth, buttonHeight, 10);

            // Cuerpo principal
            bg.fillGradientStyle(colorTop, colorTop, colorBot, colorBot, 1);
            // bg.fillRoundedRect(-buttonWidth / 2, -buttonHeight / 2, buttonWidth, buttonHeight, 10); 
            // Phaser graphics doesn't support gradient on rounded rect directly well, simulating
            bg.fillRect(-buttonWidth / 2, -buttonHeight / 2 + (isDown ? 2 : 0), buttonWidth, buttonHeight);

            // Borde exterior
            bg.lineStyle(2, borderColor, 1);
            bg.strokeRect(-buttonWidth / 2, -buttonHeight / 2 + (isDown ? 2 : 0), buttonWidth, buttonHeight);
        };

        drawButton(false, false);
        container.add(bg);

        // Texto
        const label = this.add.text(0, 0, text, {
            fontSize: '20px',
            fontFamily: Theme.fonts.main,
            color: '#fff',
            fontStyle: 'bold',
            shadow: { offsetX: 1, offsetY: 1, color: '#000', blur: 2, fill: true }
        }).setOrigin(0.5);
        container.add(label);

        // Zona interactiva
        const zone = this.add.zone(0, 0, buttonWidth, buttonHeight)
            .setInteractive({ useHandCursor: true });
        container.add(zone);

        // Eventos
        zone.on('pointerover', () => {
            drawButton(true, false);
            container.setScale(1.02);
        });

        zone.on('pointerout', () => {
            drawButton(false, false);
            container.setScale(1);
        });

        zone.on('pointerdown', () => {
            drawButton(true, true);
            container.setScale(0.98);
            label.y = 2; // Hundir texto
        });

        zone.on('pointerup', () => {
            drawButton(true, false);
            container.setScale(1.02);
            label.y = 0; // Restaurar texto
            callback();
        });

        return container;
    }

    /**
     * Inicia el juego
     */
    startGame() {
        this.cameras.main.fadeOut(500, 0, 0, 0);

        this.cameras.main.once('camerafadeoutcomplete', () => {
            this.scene.start('WorldScene');
        });
    }

    /**
     * Muestra opciones
     */
    showOptions() {
        const { width, height } = this.scale;

        const overlay = this.add.graphics();
        overlay.fillStyle(0x000000, 0.7);
        overlay.fillRect(0, 0, width, height);
        overlay.setDepth(100);

        // Panel estilo pergamino
        const panel = this.add.graphics();
        panel.fillStyle(Theme.hex(Theme.colors.panelBg), 1);
        panel.fillRoundedRect(width / 2 - 200, height / 2 - 150, 400, 300, 16);

        // Borde madera
        panel.lineStyle(4, Theme.hex(Theme.colors.border), 1);
        panel.strokeRoundedRect(width / 2 - 200, height / 2 - 150, 400, 300, 16);
        panel.setDepth(101);

        const title = this.add.text(width / 2, height / 2 - 120, '⚙️ OPCIONES', {
            fontSize: '24px',
            fontFamily: Theme.fonts.main,
            fontStyle: 'bold',
            color: Theme.colors.textPrimary
        }).setOrigin(0.5).setDepth(102);

        // Separador
        const sep = this.add.graphics();
        sep.lineStyle(2, Theme.hex(Theme.colors.textHighlight), 0.8);
        sep.lineBetween(width / 2 - 50, height / 2 - 100, width / 2 + 50, height / 2 - 100);
        sep.setDepth(102);

        // Opción de volumen
        const volumeLabel = this.add.text(width / 2 - 150, height / 2 - 50, '🔊 Volumen:', {
            fontSize: '18px',
            fontFamily: Theme.fonts.main,
            color: Theme.colors.textSecondary,
            fontStyle: 'bold'
        }).setDepth(102);

        const volumeValue = this.add.text(width / 2 + 100, height / 2 - 50, '100%', {
            fontSize: '18px',
            fontFamily: Theme.fonts.main,
            color: Theme.colors.xp
        }).setDepth(102);

        // Opción de pantalla completa
        const fullscreenLabel = this.add.text(width / 2 - 150, height / 2, '🖥️ Pantalla Completa:', {
            fontSize: '18px',
            fontFamily: Theme.fonts.main,
            color: Theme.colors.textSecondary,
            fontStyle: 'bold'
        }).setDepth(102);

        const fullscreenBtn = this.add.text(width / 2 + 100, height / 2, '[Alternar]', {
            fontSize: '16px',
            fontFamily: Theme.fonts.main,
            color: Theme.colors.buttonPrimary
        }).setInteractive({ useHandCursor: true }).setDepth(102);

        fullscreenBtn.on('pointerdown', () => {
            this.scale.toggleFullscreen();
        });

        // Botón cerrar
        const closeBtn = this.add.text(width / 2, height / 2 + 100, 'CERRAR', {
            fontSize: '16px',
            fontFamily: Theme.fonts.main,
            fontStyle: 'bold',
            color: '#fff',
            backgroundColor: Theme.colors.buttonDanger,
            padding: { x: 20, y: 10 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(102);

        // Estilo botón cerrar
        // closeBtn.setStyle({ backgroundColor: Theme.colors.buttonDanger }); // ya puesto arriba

        closeBtn.on('pointerover', () => closeBtn.setTint(0xdddddd));
        closeBtn.on('pointerout', () => closeBtn.clearTint());

        closeBtn.on('pointerdown', () => {
            overlay.destroy();
            panel.destroy();
            title.destroy();
            sep.destroy();
            volumeLabel.destroy();
            volumeValue.destroy();
            fullscreenLabel.destroy();
            fullscreenBtn.destroy();
            closeBtn.destroy();
        });
    }

    /**
     * Muestra controles
     */
    showControls() {
        const { width, height } = this.scale;

        const overlay = this.add.graphics();
        overlay.fillStyle(0x000000, 0.7);
        overlay.fillRect(0, 0, width, height);
        overlay.setDepth(100);

        const panel = this.add.graphics();
        panel.fillStyle(Theme.hex(Theme.colors.panelBg), 1);
        panel.fillRoundedRect(width / 2 - 250, height / 2 - 200, 500, 400, 16);
        panel.lineStyle(4, Theme.hex(Theme.colors.border), 1);
        panel.strokeRoundedRect(width / 2 - 250, height / 2 - 200, 500, 400, 16);
        panel.setDepth(101);

        const title = this.add.text(width / 2, height / 2 - 170, '📖 CONTROLES', {
            fontSize: '24px',
            fontFamily: Theme.fonts.main,
            fontStyle: 'bold',
            color: Theme.colors.textPrimary
        }).setOrigin(0.5).setDepth(102);

        const controls = [
            '🖱️ Click - Mover / Seleccionar',
            '1-4 - Usar hechizo',
            'S - Libro de hechizos',
            'P - Panel de estadísticas',
            'I - Inventario',
            'ESC - Menú de pausa',
            '',
            '⚔️ En combate:',
            'Click en tile - Mover (consume PM)',
            'Click + hechizo - Lanzar hechizo (consume PA)'
        ];

        controls.forEach((line, i) => {
            this.add.text(width / 2 - 200, height / 2 - 110 + i * 28, line, {
                fontSize: '16px',
                fontFamily: Theme.fonts.main,
                color: line.startsWith('⚔️') ? Theme.colors.textHighlight : Theme.colors.textSecondary
            }).setDepth(102);
        });

        const closeBtn = this.add.text(width / 2, height / 2 + 160, 'CERRAR', {
            fontSize: '16px',
            fontFamily: Theme.fonts.main,
            fontStyle: 'bold',
            color: '#fff',
            backgroundColor: Theme.colors.buttonDanger,
            padding: { x: 20, y: 10 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(102);

        closeBtn.on('pointerover', () => closeBtn.setTint(0xdddddd));
        closeBtn.on('pointerout', () => closeBtn.clearTint());

        closeBtn.on('pointerdown', () => {
            this.children.list
                .filter(c => typeof (c as any).depth === 'number' && (c as any).depth >= 100)
                .forEach(c => c.destroy());
        });
    }
}

