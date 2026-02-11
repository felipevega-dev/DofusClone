/**
 * StatsPanel.js - Panel de características estilo Dofus HD Mejorado
 */

import Phaser from 'phaser';
import { Theme } from '../styles/theme.js';
import { UIBase } from './components/UIBase.js';

export class StatsPanel extends UIBase {
    player: any;
    statTexts: Record<string, Phaser.GameObjects.Text>;
    pointsText: Phaser.GameObjects.Text | null;
    xpFill: Phaser.GameObjects.Graphics | null;
    xpText: Phaser.GameObjects.Text | null;
    avatarX: number;
    avatarY: number;
    xpBarWidth: number;
    levelClassText: Phaser.GameObjects.Text | null;

    constructor(scene: Phaser.Scene) {
        super(scene);
        this.player = null;
        this.statTexts = {};
        this.pointsText = null;
        this.xpFill = null;
        this.xpText = null;
        this.avatarX = 0;
        this.avatarY = 0;
        this.xpBarWidth = 0;
        this.levelClassText = null;
    }

    create(player: any): void {
        this.player = player;

        const { width, height } = this.scene.scale;
        const panelWidth = 440;
        const panelHeight = 620;

        // Init UIBase
        this.init(width / 2, height / 2, panelWidth, panelHeight, 'CARACTERÍSTICAS');

        // ===== AVATAR Y INFO =====
        this.createAvatarSection(-panelWidth / 2 + 25, -panelHeight / 2 + 75, panelWidth);

        // ===== STATS LATERALES (PA, PM, HP) =====
        this.createLateralStats(-panelWidth / 2 + 25, -panelHeight / 2 + 195);

        // ===== TABLA PRINCIPAL DE STATS =====
        this.createMainStatsTable(panelWidth / 2 - 275, -panelHeight / 2 + 195, 250);

        // ===== RESISTENCIAS =====
        this.createResistancesSection(-panelWidth / 2 + 25, panelHeight / 2 - 145, panelWidth - 50);

        // ===== FOOTER CON BOTÓN =====
        this.createFooter(panelWidth, panelHeight);
    }

    createAvatarSection(x: number, y: number, panelWidth: number): void {
        this.avatarX = x;
        this.avatarY = y;
        this.xpBarWidth = panelWidth - 160;

        // Avatar box con borde
        const avatarBox = this.scene.add.graphics();
        avatarBox.fillStyle(Theme.hex(Theme.colors.panelBgLight), 1); // was 0xe2d5c3
        avatarBox.fillRoundedRect(x, y, 85, 85, 8);
        avatarBox.lineStyle(2, Theme.hex(Theme.colors.border), 1);
        avatarBox.strokeRoundedRect(x, y, 85, 85, 8);
        this.container.add(avatarBox);

        const classIcons = { 'Warrior': '🛡️', 'Mage': '🧙', 'Archer': '🏹' };
        const avatar = this.scene.add.text(x + 42, y + 42, classIcons[this.player.race] || '👤', {
            fontSize: '45px'
        }).setOrigin(0.5);
        this.container.add(avatar);

        // Nombre y Nivel
        const name = this.scene.add.text(x + 100, y + 5, this.player.name || 'Héroe', Theme.getTextStyle('title', { fontSize: '20px', color: Theme.colors.textPrimary }))
            .setOrigin(0, 0);
        this.container.add(name);

        this.levelClassText = this.scene.add.text(x + 100, y + 30, `Nivel ${this.player.stats.level} • ${this.player.race}`, Theme.getTextStyle('small'))
            .setOrigin(0, 0);
        this.container.add(this.levelClassText);

        // XP Bar fondo
        const xpBg = this.scene.add.graphics();
        xpBg.fillStyle(Theme.hex(Theme.colors.textPrimary), 0.3);
        xpBg.fillRoundedRect(x + 100, y + 55, this.xpBarWidth, 14, 7);
        this.container.add(xpBg);

        // XP Bar relleno
        this.xpFill = this.scene.add.graphics();
        this.updateXpBar();
        this.container.add(this.xpFill);

        // XP Text
        this.xpText = this.scene.add.text(x + 100 + this.xpBarWidth / 2, y + 73, '', Theme.getTextStyle('small', { fontSize: '10px', fontStyle: 'bold' }))
            .setOrigin(0.5, 0);
        this.container.add(this.xpText);
    }

    updateXpBar(): void {
        if (!this.xpFill || !this.player) return;
        this.xpFill.clear();
        this.xpFill.fillStyle(Theme.hex(Theme.colors.magic), 1); // 0x4fc3f7 match

        let currentXp = 0;
        let xpNeeded = 100;
        let xpPercent = 0;

        if (typeof this.player.getXpProgress === 'function') {
            const progress = this.player.getXpProgress();
            currentXp = progress.current;
            xpNeeded = progress.needed;
            xpPercent = progress.percentage / 100;
        } else {
            currentXp = this.player.xp || 0;
            xpNeeded = (this.player.stats.level || 1) * 100;
            xpPercent = Math.min(currentXp / xpNeeded, 1);
        }

        if (xpPercent > 0) {
            this.xpFill.fillRoundedRect(this.avatarX + 100, this.avatarY + 55, this.xpBarWidth * xpPercent, 14, 7);
        }

        if (this.xpText) {
            this.xpText.setText(`XP: ${currentXp} / ${xpNeeded}`);
        }
    }

    createLateralStats(x: number, y: number): void {
        const stats = [
            { iconKey: 'icon_vit', key: 'hp', color: Theme.colors.hp, getValue: () => `${this.player.stats.hp}` },
            { iconKey: 'icon_pa', key: 'pa', color: Theme.colors.pa, getValue: () => this.player.stats.pa || 6 },
            { iconKey: 'icon_pm', key: 'pm', color: Theme.colors.mp, getValue: () => this.player.stats.pm || 3 },
            { iconKey: 'icon_ini', key: 'initiative', color: Theme.colors.textHighlight, getValue: () => this.player.stats.characteristics?.agi || 0 }
        ];

        stats.forEach((stat, i) => {
            const rowY = y + (i * 62);

            const iconBg = this.scene.add.graphics();
            iconBg.fillStyle(Theme.hex(Theme.colors.panelBgLight), 1);
            iconBg.fillRoundedRect(x, rowY, 48, 48, 6);
            iconBg.lineStyle(2, Theme.hex(Theme.colors.border), 0.8);
            iconBg.strokeRoundedRect(x, rowY, 48, 48, 6);
            this.container.add(iconBg);

            // Placeholder for image if not found, or text
            // Assumes images are loaded. If not, fallback to text?
            // Existing code used 'icon_vit' etc. Assuming they exist.
            try {
                const icon = this.scene.add.image(x + 24, rowY + 24, stat.iconKey).setDisplaySize(30, 30);
                this.container.add(icon);
            } catch (e) {
                const icon = this.scene.add.text(x + 24, rowY + 24, '?', { fontSize: '20px' }).setOrigin(0.5);
                this.container.add(icon);
            }

            const valText = this.scene.add.text(x + 75, rowY + 24, String(stat.getValue()), {
                fontSize: '18px',
                fontStyle: 'bold',
                color: stat.color,
                stroke: '#ffffff',
                strokeThickness: 2
            }).setOrigin(0, 0.5);
            this.container.add(valText);
            this.statTexts[stat.key] = valText;
        });
    }

    createMainStatsTable(x: number, y: number, tableWidth: number): void {
        const characteristics = [
            { key: 'vit', name: 'Vitalidad', iconKey: 'icon_vit' },
            { key: 'str', name: 'Fuerza', iconKey: 'icon_str' },
            { key: 'int', name: 'Inteligencia', iconKey: 'icon_int' },
            { key: 'agi', name: 'Agilidad', iconKey: 'icon_agi' },
            { key: 'cha', name: 'Suerte', iconKey: 'icon_cha' },
            { key: 'wis', name: 'Sabiduría', iconKey: 'icon_wis' }
        ];

        characteristics.forEach((stat, i) => {
            const rowY = y + (i * 38);

            const rowBg = this.scene.add.graphics();
            rowBg.fillStyle(0x000000, 0.05);
            rowBg.fillRect(x, rowY, tableWidth, 34);
            this.container.add(rowBg);

            const iconFrame = this.scene.add.graphics();
            iconFrame.lineStyle(1.5, Theme.hex(Theme.colors.border), 1);
            iconFrame.strokeRect(x + 5, rowY + 5, 24, 24);
            this.container.add(iconFrame);

            try {
                const icon = this.scene.add.image(x + 17, rowY + 17, stat.iconKey).setDisplaySize(20, 20);
                this.container.add(icon);
            } catch (e) { }

            const nameText = this.scene.add.text(x + 40, rowY + 17, stat.name, Theme.getTextStyle('body', { fontStyle: 'bold' }))
                .setOrigin(0, 0.5);
            this.container.add(nameText);

            const val = stat.key === 'vit' ? this.player.stats.vit : (this.player.stats.characteristics?.[stat.key] || 0);
            const valText = this.scene.add.text(x + tableWidth - 55, rowY + 17, String(val), Theme.getTextStyle('body', { color: '#000000', fontStyle: 'bold' }))
                .setOrigin(0.5);
            this.container.add(valText);
            this.statTexts[stat.key] = valText;

            // Botón "+"
            const plusBtn = this.scene.add.container(x + tableWidth - 20, rowY + 17);
            const btnCirc = this.scene.add.graphics();
            btnCirc.fillStyle(Theme.hex(Theme.colors.xp), 1);
            btnCirc.fillCircle(0, 0, 12);
            btnCirc.lineStyle(1, 0xffffff, 1);
            btnCirc.strokeCircle(0, 0, 12);

            const btnSign = this.scene.add.text(0, 0, '+', { fontSize: '16px', fontStyle: 'bold', color: '#fff' }).setOrigin(0.5);
            plusBtn.add([btnCirc, btnSign]);
            plusBtn.setInteractive({
                hitArea: new Phaser.Geom.Circle(0, 0, 12),
                hitAreaCallback: Phaser.Geom.Circle.Contains,
                useHandCursor: true
            });

            plusBtn.on('pointerdown', () => this.addPoint(stat.key));
            plusBtn.on('pointerover', () => btnCirc.setAlpha(0.8));
            plusBtn.on('pointerout', () => btnCirc.setAlpha(1));
            this.container.add(plusBtn);
        });
    }

    createResistancesSection(x: number, y: number, sectionWidth: number): void {
        const bg = this.scene.add.graphics();
        bg.fillStyle(0x000000, 0.1);
        bg.fillRoundedRect(x, y, sectionWidth, 80, 8);
        this.container.add(bg);

        const title = this.scene.add.text(x + 10, y + 10, 'RESISTENCIAS ELEMENTALES', Theme.getTextStyle('small', { fontStyle: 'bold' }));
        this.container.add(title);

        const elements = [
            { icon: '⚪', color: '#757575' }, { icon: '🟤', color: '#795548' },
            { icon: '🔥', color: '#e64a19' }, { icon: '💧', color: '#1976d2' },
            { icon: '💨', color: '#0097a7' }
        ];

        const cellWidth = sectionWidth / 5;
        elements.forEach((elem, i) => {
            const cellX = x + (i * cellWidth) + (cellWidth / 2);
            const iconText = this.scene.add.text(cellX, y + 35, elem.icon, { fontSize: '20px' }).setOrigin(0.5);
            this.container.add(iconText);

            const valueText = this.scene.add.text(cellX, y + 60, '0%', {
                fontSize: '13px', fontStyle: 'bold', color: elem.color
            }).setOrigin(0.5);
            this.container.add(valueText);
        });
    }

    createFooter(panelWidth: number, panelHeight: number): void {
        const footerY = panelHeight / 2 - 40;

        const ptsLabel = this.scene.add.text(-panelWidth / 2 + 30, footerY, 'PUNTOS DISPONIBLES:', Theme.getTextStyle('small', { fontStyle: 'bold' }))
            .setOrigin(0, 0.5);
        this.container.add(ptsLabel);

        this.pointsText = this.scene.add.text(-panelWidth / 2 + 185, footerY, String(this.player.stats.characteristicPoints || 0), {
            fontSize: '22px', color: Theme.colors.textHighlight, fontStyle: 'bold'
        }).setOrigin(0, 0.5);
        this.container.add(this.pointsText);
    }


    addPoint(statKey: string): void {
        if (!this.player || (this.player.stats.characteristicPoints || 0) <= 0) return;

        if (statKey === 'vit') {
            this.player.stats.vit++;
            this.player.stats.maxHp += 2;
            this.player.stats.hp += 2;
        } else {
            if (!this.player.stats.characteristics) this.player.stats.characteristics = {};
            this.player.stats.characteristics[statKey] = (this.player.stats.characteristics[statKey] || 0) + 1;
        }

        this.player.stats.characteristicPoints--;
        this.updateDisplay();
        this.scene.events.emit('stat-changed', { stat: statKey, player: this.player });
    }

    updateDisplay(): void {
        if (!this.player || !this.container) return;

        if (this.levelClassText) {
            this.levelClassText.setText(`Nivel ${this.player.stats.level} • ${this.player.race}`);
        }
        this.updateXpBar();

        this.pointsText?.setText(String(this.player.stats.characteristicPoints || 0));

        if (this.statTexts.hp) this.statTexts.hp.setText(`${this.player.stats.hp}`);

        ['vit', 'str', 'int', 'agi', 'cha', 'wis'].forEach(key => {
            if (this.statTexts[key]) {
                const val = key === 'vit' ? this.player.stats.vit : (this.player.stats.characteristics?.[key] || 0);
                this.statTexts[key].setText(String(val));
            }
        });
    }
}