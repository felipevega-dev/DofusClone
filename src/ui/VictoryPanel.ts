/**
 * VictoryPanel.js - Pantalla de victoria detallada (Estilo Tabla)
 */
import Phaser from 'phaser';
import { Theme } from '../styles/theme.js';

export class VictoryPanel extends Phaser.Scene {
    worldScene: any;
    data: any;

    constructor() {
        super({ key: 'VictoryPanel' });
    }

    init(data) {
        this.worldScene = data.worldScene;
        this.data = data; // { xp, kamas, drops, duration, rounds, participants }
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
        const panelWidth = 900;
        const panelHeight = 500;
        const panelX = centerX - panelWidth / 2;
        const panelY = centerY - panelHeight / 2;

        // === HEADER ===
        // Cinta de Victoria
        const ribbonY = panelY - 40;
        const ribbonGraphics = this.add.graphics();

        // Cuerpo cinta
        ribbonGraphics.fillStyle(Theme.hex(Theme.colors.textHighlight), 1);
        ribbonGraphics.fillRect(panelX - 20, ribbonY, 300, 60);

        // Adornos cinta
        ribbonGraphics.fillStyle(Theme.hex(Theme.colors.buttonPrimaryHover), 1);
        ribbonGraphics.fillTriangle(
            panelX + 280, ribbonY,
            panelX + 280, ribbonY + 60,
            panelX + 310, ribbonY + 30
        );

        this.add.text(panelX + 20, ribbonY + 10, 'VICTORIA', {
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

        this.add.text(panelX + 400, ribbonY + 20, `⏱️ ${timeStr}  |  🔄 ${this.data.rounds || 1} turnos`, {
            fontSize: Theme.fonts.size.m,
            fontFamily: Theme.fonts.main,
            color: '#fff',
            fontStyle: 'bold'
        });

        // === TABLA ===
        const tableY = panelY + 40;
        const headerAccumY = 35;

        // Fondo Panel Principal
        const panelBg = this.add.graphics();
        panelBg.fillStyle(Theme.hex(Theme.colors.panelBg), 1);
        panelBg.fillRoundedRect(panelX, tableY, panelWidth, panelHeight - 80, 12);
        panelBg.lineStyle(4, Theme.hex(Theme.colors.border), 1);
        panelBg.strokeRoundedRect(panelX, tableY, panelWidth, panelHeight - 80, 12);

        // Columnas
        // Name (40%), Lvl (10%), XP (15%), Kamas (10%), Drops (25%)
        const cols = [
            { name: '', x: 0, width: 340 }, // Iconos ganadores/perdedores
            { name: 'Nivel', x: 340, width: 80 },
            { name: 'XP ganada', x: 420, width: 120 },
            { name: 'Kamas', x: 540, width: 100 },
            { name: 'Objetos', x: 640, width: 260 }
        ];

        // Headers de columna
        const headerBg = this.add.graphics();
        headerBg.fillStyle(Theme.hex(Theme.colors.panelBgDark), 1);
        // headerBg.fillRect(panelX + 2, tableY + 2, panelWidth - 4, headerAccumY); // Top radius fix needed if rect
        // Simplificado:
        headerBg.beginPath();
        headerBg.moveTo(panelX + 2, tableY + headerAccumY);
        headerBg.lineTo(panelX + panelWidth - 2, tableY + headerAccumY);
        headerBg.lineTo(panelX + panelWidth - 2, tableY + 12); // Corner approx
        headerBg.lineTo(panelX + 2, tableY + 12);
        headerBg.closePath();
        headerBg.fillPath();

        headerBg.lineStyle(2, Theme.hex(Theme.colors.border), 1);
        headerBg.moveTo(panelX, tableY + headerAccumY); // Línea separadora
        headerBg.lineTo(panelX + panelWidth, tableY + headerAccumY);
        headerBg.strokePath();

        cols.forEach(col => {
            if (col.name) {
                this.add.text(panelX + col.x + col.width / 2, tableY + 10, col.name, {
                    fontSize: Theme.fonts.size.s,
                    fontFamily: Theme.fonts.main,
                    color: Theme.colors.textSecondary,
                    fontStyle: 'bold'
                }).setOrigin(0.5, 0);
            }
        });

        let currentY = tableY + headerAccumY;

        // === GANADORES (Winners) ===
        // Header de sección
        const winnersHeader = this.add.container(panelX, currentY);
        const whBg = this.add.graphics();
        whBg.fillStyle(Theme.hex(Theme.colors.xp), 0.2);
        whBg.fillRect(0, 0, panelWidth, 30);
        winnersHeader.add(whBg);

        const trophyIcon = this.add.text(15, 5, '🏆 Ganadores', {
            fontSize: Theme.fonts.size.m,
            color: Theme.colors.xp,
            fontStyle: 'bold',
            fontFamily: Theme.fonts.main
        });
        winnersHeader.add(trophyIcon);

        currentY += 30;

        // Fila Jugador (y summons si las hubiera y contaran, pero solo ponemos al jugador por ahora)
        this.createRow(panelX, currentY, cols, {
            isWinner: true,
            name: this.data.player.name,
            level: this.data.player.stats.level,
            xp: this.data.xp,
            kamas: this.data.kamas,
            drops: this.data.drops || [],
            avatar: '👤' // Placeholder icon
        });
        currentY += 45;

        // === PERDEDORES (Losers) ===
        const losersHeader = this.add.container(panelX, currentY);
        const lhBg = this.add.graphics();
        lhBg.fillStyle(Theme.hex(Theme.colors.buttonDanger), 0.1);
        lhBg.fillRect(0, 0, panelWidth, 30);
        losersHeader.add(lhBg);

        const skullIcon = this.add.text(15, 5, '💀 Perdedores', {
            fontSize: Theme.fonts.size.m,
            color: Theme.colors.buttonDanger,
            fontStyle: 'bold',
            fontFamily: Theme.fonts.main
        });
        losersHeader.add(skullIcon);

        currentY += 30;

        // Filas Enemigos
        const enemies = this.data.enemies || [];
        enemies.forEach(enemy => {
            // No drop ni xp por enemigo individual para visualización, solo info
            this.createRow(panelX, currentY, cols, {
                isWinner: false,
                name: enemy.name || 'Enemigo',
                level: enemy.stats?.level || 1,
                xp: 0,
                kamas: 0,
                drops: [],
                avatar: '👿'
            });
            currentY += 45;
        });

        // === BOTONES ===
        const btnY = panelY + panelHeight - 20;
        const closeBtn = this.createButton(centerX, btnY, 'CERRAR', Theme.colors.xp); // Verde

        closeBtn.on('pointerdown', () => this.close());

        // Botón "X" en la esquina superior derecha
        const xBtn = this.add.text(panelX + panelWidth - 30, tableY - 20, '❌', {
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        xBtn.on('pointerdown', () => this.close());
    }

    createRow(x, y, cols, data) {
        // Fondo fila (alternar si se quisiera, pero simple por ahora)
        const rowBg = this.add.graphics();
        rowBg.fillStyle(Theme.hex(Theme.colors.background), 0.05);
        rowBg.lineStyle(1, Theme.hex(Theme.colors.borderLight));
        rowBg.strokeRect(x, y, 900, 40);

        // Nombre e Icono
        const nameColor = data.isWinner ? Theme.colors.textPrimary : Theme.colors.textSecondary;
        this.add.text(x + 50, y + 10, data.name, {
            fontSize: Theme.fonts.size.m,
            fontFamily: Theme.fonts.main,
            color: nameColor,
            fontStyle: data.isWinner ? 'bold' : 'normal'
        });

        // Avatar simple
        this.add.text(x + 15, y + 8, data.avatar, { fontSize: '20px' });

        // Nivel
        this.add.text(x + cols[1].x + cols[1].width / 2, y + 12, `${data.level}`, {
            fontSize: Theme.fonts.size.m,
            fontFamily: Theme.fonts.main,
            color: Theme.colors.textPrimary
        }).setOrigin(0.5, 0);

        if (data.isWinner) {
            // XP
            this.add.text(x + cols[2].x + cols[2].width / 2, y + 12, `+${data.xp}`, {
                fontSize: Theme.fonts.size.m,
                fontFamily: Theme.fonts.main,
                color: Theme.colors.textHighlight,
                fontStyle: 'bold'
            }).setOrigin(0.5, 0);

            // Kamas
            this.add.text(x + cols[3].x + cols[3].width / 2, y + 12, `${data.kamas}`, {
                fontSize: Theme.fonts.size.m,
                fontFamily: Theme.fonts.main,
                color: Theme.colors.borderGold,
                fontStyle: 'bold'
            }).setOrigin(0.5, 0);

            // Drops (Iconos mini)
            const dropLimit = 5;
            data.drops.slice(0, dropLimit).forEach((drop, i) => {
                const dropX = x + cols[4].x + 20 + (i * 40);

                // Fondo item mini
                const itemBg = this.add.graphics();
                itemBg.fillStyle(Theme.hex('#efebe9'), 1);
                itemBg.fillRoundedRect(dropX, y + 5, 32, 32, 4);
                itemBg.lineStyle(1, Theme.hex(Theme.colors.border), 1);
                itemBg.strokeRoundedRect(dropX, y + 5, 32, 32, 4);

                // Icono
                this.add.text(dropX + 16, y + 21, drop.icon || '?', {
                    fontSize: '18px'
                }).setOrigin(0.5);

                // Tooltip simple
                const zone = this.add.zone(dropX + 16, y + 21, 32, 32).setInteractive();
                zone.on('pointerover', () => {
                    // Tooltip logic could go here
                });
            });
        }
    }

    createButton(x, y, text, colorHex) {
        const container = this.add.container(x, y);

        const bg = this.add.graphics();
        const drawBtn = (hover) => {
            bg.clear();
            bg.fillStyle(Theme.hex(colorHex), 1);
            bg.fillRoundedRect(-60, -20, 120, 40, 8);
            bg.lineStyle(2, Theme.hex(Theme.colors.border), 1);
            bg.strokeRoundedRect(-60, -20, 120, 40, 8);

            if (hover) {
                bg.lineStyle(2, 0xffffff, 0.5);
                bg.strokeRoundedRect(-58, -18, 116, 36, 6);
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
        container.setSize(120, 40);
        container.setInteractive(new Phaser.Geom.Rectangle(-60, -20, 120, 40), Phaser.Geom.Rectangle.Contains);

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
            this.worldScene.finishCombat();
        }
    }
}

