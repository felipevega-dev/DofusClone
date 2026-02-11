/**
 * ShopSystem.js - Sistema de tienda para NPCs mercaderes
 * Permite comprar items con Kamas
 */

import type Phaser from 'phaser';
import type { MerchantConfig } from '../types/index.js';
import { ITEM_DATABASE } from '../core/ItemDatabase.js';
import { Theme } from '../styles/theme.js';

type WorldSceneLike = Phaser.Scene & {
    player?: any;
    inventory?: { addItem(itemId: string, quantity: number): void };
    updatePlayerInfo?: () => void;
};

export class ShopSystem {
    scene: WorldSceneLike;
    isVisible: boolean;
    currentMerchant: MerchantConfig | null;
    container: Phaser.GameObjects.Container | null;
    titleText: Phaser.GameObjects.Text;
    kamasText: Phaser.GameObjects.Text;
    itemsContainer: Phaser.GameObjects.Container;

    constructor(scene: WorldSceneLike) {
        this.scene = scene;
        this.isVisible = false;
        this.currentMerchant = null;

        this.container = null;
    }

    create(): void {
        const { width, height } = this.scene.scale;

        this.container = this.scene.add.container(width / 2, height / 2);
        this.container.setDepth(4500);
        this.container.setScrollFactor(0);
        this.container.setVisible(false);

        // Panel
        const panelWidth = 520;
        const panelHeight = 420;

        // Overlay
        const overlay = this.scene.add.graphics();
        overlay.fillStyle(0x000000, 0.55);
        overlay.fillRect(-width / 2, -height / 2, width, height);
        this.container.add(overlay);

        const panel = this.scene.add.graphics();
        panel.fillStyle(Theme.hex(Theme.colors.panelBgDark), 0.97);
        panel.fillRoundedRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 14);
        panel.lineStyle(3, Theme.hex(Theme.colors.borderGold), 1);
        panel.strokeRoundedRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 14);
        this.container.add(panel);

        const header = this.scene.add.graphics();
        header.fillStyle(Theme.hex(Theme.colors.borderLight), 0.25);
        header.fillRoundedRect(-panelWidth / 2 + 6, -panelHeight / 2 + 6, panelWidth - 12, 52, 10);
        this.container.add(header);

        // Título
        this.titleText = this.scene.add.text(0, -panelHeight / 2 + 30, 'TIENDA', Theme.getTextStyle('title', {
            color: Theme.colors.textGold,
            fontSize: Theme.fonts.size.l
        })).setOrigin(0.5);
        this.container.add(this.titleText);

        // Kamas
        this.kamasText = this.scene.add.text(-panelWidth / 2 + 20, -panelHeight / 2 + 22, '', Theme.getTextStyle('small', {
            color: Theme.colors.textGold
        }));
        this.container.add(this.kamasText);

        // Contenedor de items
        this.itemsContainer = this.scene.add.container(0, 0);
        this.container.add(this.itemsContainer);

        // Cerrar
        const closeBtn = this.scene.add.text(panelWidth / 2 - 25, -panelHeight / 2 + 20, '✕', {
            fontFamily: Theme.fonts.main,
            fontSize: Theme.fonts.size.l,
            color: Theme.colors.buttonDanger,
            fontStyle: 'bold'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        closeBtn.on('pointerdown', () => this.close());
        this.container.add(closeBtn);
    }

    open(merchant: MerchantConfig): void {
        this.currentMerchant = merchant;
        this.titleText.setText(`🛒 ${merchant.name}`);
        this.kamasText.setText(`💰 ${this.scene.player?.kamas || 0}`);

        // Limpiar items anteriores
        this.itemsContainer.removeAll(true);

        // Mostrar items de la tienda
        const startY = -80;
        const rowHeight = 58;

        merchant.shopItems.forEach((itemId, i) => {
            const item = ITEM_DATABASE[itemId];

            if (!item) return;

            const y = startY + i * rowHeight;

            const rowBg = this.scene.add.graphics();
            rowBg.fillStyle(Theme.hex(Theme.colors.borderLight), 0.08);
            rowBg.fillRoundedRect(-panelWidth / 2 + 20, y - 22, panelWidth - 40, 44, 8);
            this.itemsContainer.add(rowBg);

            // Icono
            const icon = this.scene.add.text(-150, y, item.icon, {
                fontSize: '22px'
            }).setOrigin(0.5);
            this.itemsContainer.add(icon);

            // Nombre
            const name = this.scene.add.text(-100, y - 8, item.name, {
                fontFamily: Theme.fonts.main,
                fontSize: Theme.fonts.size.m,
                color: Theme.colors.textLight
            });
            this.itemsContainer.add(name);

            // Descripción
            const desc = this.scene.add.text(-100, y + 10, item.description, {
                fontFamily: Theme.fonts.main,
                fontSize: Theme.fonts.size.xs,
                color: Theme.colors.textSecondary
            });
            this.itemsContainer.add(desc);

            // Precio
            const price = this.scene.add.text(80, y, `${item.price} 💰`, {
                fontFamily: Theme.fonts.main,
                fontSize: Theme.fonts.size.s,
                color: Theme.colors.textGold
            }).setOrigin(0, 0.5);
            this.itemsContainer.add(price);

            // Botón comprar
            const btnWidth = 92;
            const btnHeight = 26;
            const btnX = 110;
            const btnY = y - btnHeight / 2;

            const buyBtnBg = this.scene.add.graphics();
            buyBtnBg.fillStyle(Theme.hex(Theme.colors.buttonSecondary), 1);
            buyBtnBg.fillRoundedRect(btnX, btnY, btnWidth, btnHeight, 8);

            const buyBtnText = this.scene.add.text(btnX + btnWidth / 2, y, 'COMPRAR', Theme.getTextStyle('small', {
                color: '#ffffff',
                fontStyle: 'bold'
            })).setOrigin(0.5);

            const buyBtnZone = this.scene.add.zone(btnX + btnWidth / 2, y, btnWidth, btnHeight)
                .setInteractive({ useHandCursor: true });

            buyBtnZone.on('pointerover', () => {
                buyBtnBg.clear();
                buyBtnBg.fillStyle(Theme.hex(Theme.colors.buttonSecondaryHover), 1);
                buyBtnBg.fillRoundedRect(btnX, btnY, btnWidth, btnHeight, 8);
            });

            buyBtnZone.on('pointerout', () => {
                buyBtnBg.clear();
                buyBtnBg.fillStyle(Theme.hex(Theme.colors.buttonSecondary), 1);
                buyBtnBg.fillRoundedRect(btnX, btnY, btnWidth, btnHeight, 8);
            });

            buyBtnZone.on('pointerdown', () => this.buyItem(itemId, item.price));

            this.itemsContainer.add(buyBtnBg);
            this.itemsContainer.add(buyBtnText);
            this.itemsContainer.add(buyBtnZone);
        });

        this.container.setVisible(true);
        this.isVisible = true;
        this.scene.events.emit('ui-panel-opened');
    }

    buyItem(itemId: string, price: number): void {
        const player = this.scene.player;

        if (!player || (player.kamas || 0) < price) {
            const msg = this.scene.add.text(0, 100, '❌ No tienes suficientes Kamas', {
                fontSize: '14px',
                color: '#ff8888'
            }).setOrigin(0.5).setDepth(4600);

            this.scene.time.delayedCall(1500, () => msg.destroy());
            return;
        }

        // Comprar
        player.kamas -= price;
        this.scene.inventory?.addItem(itemId, 1);

        this.kamasText.setText(`💰 ${player.kamas}`);
        this.scene.updatePlayerInfo?.();

        // Feedback
        const msg = this.scene.add.text(0, 100, '✅ ¡Comprado!', {
            fontSize: '14px',
            color: '#88ff88'
        }).setOrigin(0.5).setDepth(4600);

        this.scene.time.delayedCall(1000, () => msg.destroy());
    }

    close(): void {
        this.container.setVisible(false);
        this.isVisible = false;
        this.currentMerchant = null;
        this.scene.events.emit('ui-panel-closed');
    }
}
