/**
 * ShopSystem.js - Sistema de tienda para NPCs mercaderes
 * Permite comprar items con Kamas
 */

import type Phaser from 'phaser';
import type { MerchantConfig } from '../types/index.js';
import { ITEM_DATABASE } from '../core/ItemDatabase.js';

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
        this.container.setVisible(false);

        // Panel
        const panelWidth = 400;
        const panelHeight = 350;

        // Overlay
        const overlay = this.scene.add.graphics();
        overlay.fillStyle(0x000000, 0.7);
        overlay.fillRect(-width / 2, -height / 2, width, height);
        this.container.add(overlay);

        const panel = this.scene.add.graphics();
        panel.fillStyle(0x2a2a4a, 0.95);
        panel.fillRoundedRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 12);
        panel.lineStyle(3, 0xffcc00, 1);
        panel.strokeRoundedRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 12);
        this.container.add(panel);

        // Título
        this.titleText = this.scene.add.text(0, -panelHeight / 2 + 25, '🛒 TIENDA', {
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffcc00'
        }).setOrigin(0.5);
        this.container.add(this.titleText);

        // Kamas
        this.kamasText = this.scene.add.text(-panelWidth / 2 + 20, -panelHeight / 2 + 20, '', {
            fontSize: '12px',
            color: '#ffcc00'
        });
        this.container.add(this.kamasText);

        // Contenedor de items
        this.itemsContainer = this.scene.add.container(0, 0);
        this.container.add(this.itemsContainer);

        // Cerrar
        const closeBtn = this.scene.add.text(panelWidth / 2 - 25, -panelHeight / 2 + 20, '✕', {
            fontSize: '20px',
            color: '#ff6666'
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

        merchant.shopItems.forEach((itemId, i) => {
            const item = ITEM_DATABASE[itemId];

            if (!item) return;

            const y = startY + i * 50;

            // Icono
            const icon = this.scene.add.text(-150, y, item.icon, {
                fontSize: '22px'
            }).setOrigin(0.5);
            this.itemsContainer.add(icon);

            // Nombre
            const name = this.scene.add.text(-100, y - 8, item.name, {
                fontSize: '14px',
                color: '#ffffff'
            });
            this.itemsContainer.add(name);

            // Descripción
            const desc = this.scene.add.text(-100, y + 10, item.description, {
                fontSize: '10px',
                color: '#888888'
            });
            this.itemsContainer.add(desc);

            // Precio
            const price = this.scene.add.text(80, y, `${item.price} 💰`, {
                fontSize: '12px',
                color: '#ffcc00'
            }).setOrigin(0, 0.5);
            this.itemsContainer.add(price);

            // Botón comprar
            const buyBtn = this.scene.add.text(150, y, '[COMPRAR]', {
                fontSize: '11px',
                color: '#88ff88'
            }).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });

            buyBtn.on('pointerdown', () => this.buyItem(itemId, item.price));
            this.itemsContainer.add(buyBtn);
        });

        this.container.setVisible(true);
        this.isVisible = true;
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
    }
}
