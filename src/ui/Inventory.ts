/**
 * Inventory.js - Sistema de inventario estilo Dofus
 * Gestiona objetos, equipamiento y visualización con estética mejorada
 */

import type Phaser from 'phaser';
import { ITEM_DATABASE } from '../core/ItemDatabase.js';
import { Theme } from '../styles/theme.js';
import { UIBase } from './components/UIBase.js';

// Re-exportar para compatibilidad
export { ITEM_DATABASE };

export class Inventory extends UIBase {
    player: any;
    items: any[];
    maxSlots: number;
    equipped: Record<string, string | null>;
    itemSlots: any[];
    equipSlots: Record<string, any>;
    dofusSlots: any[];
    activeFilter: string;
    filterButtons: any[];
    podsText: Phaser.GameObjects.Text | null;
    kamasText: Phaser.GameObjects.Text | null;
    descTitle: Phaser.GameObjects.Text | null;
    descText: Phaser.GameObjects.Text | null;

    constructor(scene) {
        super(scene);
        this.player = null;

        // Items (array de { itemId, quantity })
        this.items = [];
        this.maxSlots = 40; // 5x8 grid approx

        // Equipamiento equipado
        this.equipped = {
            helmet: null,
            cape: null,
            amulet: null,
            weapon: null,
            shield: null,
            ring1: null,
            ring2: null,
            belt: null,
            boots: null,
            pet: null,
            dofus1: null,
            dofus2: null,
            dofus3: null,
            dofus4: null,
            dofus5: null,
            dofus6: null
        };

        this.itemSlots = [];
        this.equipSlots = {};
        this.dofusSlots = [];
        this.activeFilter = 'Todo';
        this.filterButtons = [];
        this.podsText = null;
        this.kamasText = null;
        this.descTitle = null;
        this.descText = null;
    }

    /**
     * Inicializa el inventario
     */
    create(player) {
        this.player = player;
        this.loadEquippedItems();

        const { width, height } = this.scene.scale;

        // Usar UIBase para inicializar contenedor y marco
        const panelWidth = 900;
        const panelHeight = 550;

        // Inicializa background, header, close button, overlay
        this.init(width / 2, height / 2, panelWidth, panelHeight, 'INVENTARIO');

        // --- Layout Configuration ---
        const colWidth = panelWidth / 3;

        // Sections
        // 1. Left: Avatar Preview
        this.createAvatarSection(-panelWidth / 2 + colWidth / 2, -20, colWidth - 20, 400);

        // 2. Center: Equipment Slots
        this.createEquipmentSection(0, -20, colWidth - 10, 400);

        // 3. Right: Inventory Grid
        this.createInventorySection(panelWidth / 2 - colWidth / 2, -20, colWidth - 20, 400);

        // 4. Bottom: Description Panel
        this.createDescriptionSection(0, panelHeight / 2 - 60, panelWidth - 40, 100);
    }

    loadEquippedItems() {
        if (this.player.equippedItems) {
            this.equipped = { ...this.equipped, ...this.player.equippedItems };
        }
    }

    // --- SECCIÓN 1: AVATAR ---
    createAvatarSection(x, y, w, h) {
        // Title
        const title = this.scene.add.text(x, -210, 'Vista previa', Theme.getTextStyle('header'))
            .setOrigin(0.5);
        this.container.add(title);

        // Avatar Placeholder / Image
        const avatarBg = this.scene.add.graphics();
        avatarBg.fillStyle(0x000000, 0.1);
        avatarBg.fillEllipse(x, y + 50, 140, 40); // Sombra suelo
        this.container.add(avatarBg);

        const avatarPlaceholder = this.scene.add.text(x, y - 20, '👤', { fontSize: '120px' }).setOrigin(0.5);
        this.container.add(avatarPlaceholder);

        const name = this.scene.add.text(x, y + 80, this.player.name || 'Héroe', Theme.getTextStyle('title', { fontSize: '18px', color: Theme.colors.textPrimary }))
            .setOrigin(0.5);
        this.container.add(name);

        const lvl = this.scene.add.text(x, y + 105, `Nivel ${this.player.stats.level || 1}`, Theme.getTextStyle('small'))
            .setOrigin(0.5);
        this.container.add(lvl);
    }

    // --- SECCIÓN 2: EQUIPAMIENTO ---
    createEquipmentSection(x, y, w, h) {
        // Title
        const title = this.scene.add.text(x, -210, 'Equipo', Theme.getTextStyle('header'))
            .setOrigin(0.5);
        this.container.add(title);

        // Silhouette
        const silhouette = this.scene.add.text(x, y, '🛡️', { fontSize: '150px' }).setOrigin(0.5);
        silhouette.setAlpha(0.1);
        this.container.add(silhouette);

        // Layout de slots
        const slotsConfig = [
            { key: 'helmet', x: 0, y: -140, icon: '🧢' },
            { key: 'amulet', x: 0, y: -80, icon: '📿' },
            { key: 'weapon', x: -80, y: 0, icon: '⚔️' },
            { key: 'shield', x: 80, y: 0, icon: '🛡️' },
            { key: 'ring1', x: -80, y: 60, icon: '💍' },
            { key: 'ring2', x: 80, y: 60, icon: '💍' },
            { key: 'belt', x: 0, y: 10, icon: '🥋' },
            { key: 'boots', x: 0, y: 80, icon: '👢' },
            { key: 'cape', x: 80, y: -100, icon: '🧥' },
            { key: 'pet', x: -80, y: -100, icon: '🐾' }
        ];

        slotsConfig.forEach(cfg => {
            this.createEquipSlot(cfg.key, x + cfg.x, y + cfg.y, cfg.icon);
        });

        // Dofus Slots
        const dofusY = y + 140;
        for (let i = 1; i <= 6; i++) {
            this.createEquipSlot(`dofus${i}`, x + (i - 3.5) * 45, dofusY, '🥚', 40);
        }

        // Pods Bar
        const barW = 200;
        const barH = 12;
        const barY = y + 180;

        // Bg
        const barBg = this.scene.add.rectangle(x, barY, barW, barH, 0x000000, 0.2);
        this.container.add(barBg);

        // Fill
        const barFill = this.scene.add.rectangle(x - barW / 2, barY, barW * 0.2, barH, Theme.hex(Theme.colors.energy), 1).setOrigin(0, 0.5);
        this.container.add(barFill);

        this.podsText = this.scene.add.text(x, barY + 15, 'Pods: 200 / 1000', Theme.getTextStyle('small'))
            .setOrigin(0.5);
        this.container.add(this.podsText);
    }

    createEquipSlot(key, x, y, iconChar, size = 50) {
        const slotContainer = this.scene.add.container(x, y);
        this.container.add(slotContainer);

        const bg = this.scene.add.graphics();
        const draw = (isHover) => {
            bg.clear();
            bg.fillStyle(isHover ? Theme.hex(Theme.colors.panelBgLight) : Theme.hex(Theme.colors.common), 1);
            bg.fillRoundedRect(-size / 2, -size / 2, size, size, 6);
            bg.lineStyle(1, Theme.hex(Theme.colors.border), 0.5);
            bg.strokeRoundedRect(-size / 2, -size / 2, size, size, 6);
        };
        draw(false);
        slotContainer.add(bg);

        const placeholder = this.scene.add.text(0, 0, iconChar, { fontSize: size === 50 ? '24px' : '20px' }).setOrigin(0.5);
        placeholder.setAlpha(0.3);
        slotContainer.add(placeholder);

        const itemIcon = this.scene.add.text(0, 0, '', { fontSize: size === 50 ? '28px' : '24px' }).setOrigin(0.5);
        slotContainer.add(itemIcon);

        const zone = this.scene.add.zone(0, 0, size, size).setInteractive({ useHandCursor: true });

        zone.on('pointerover', () => {
            draw(true);
            const itemId = this.equipped[key];
            if (itemId) this.showItemDescription(ITEM_DATABASE[itemId]);
        });

        zone.on('pointerout', () => {
            draw(false);
            this.clearDescription();
        });

        zone.on('pointerdown', () => this.unequipSlot(key));
        slotContainer.add(zone);

        this.equipSlots[key] = { container: slotContainer, icon: itemIcon, placeholder };
    }


    // --- SECCIÓN 3: GRID INVENTARIO ---
    createInventorySection(x, y, w, h) {
        // Title
        const title = this.scene.add.text(x, -210, 'Mochila', Theme.getTextStyle('header'))
            .setOrigin(0.5);
        this.container.add(title);

        // Filters Area
        const filterY = y - 170;
        const filters = ['Todo', 'Equip', 'Consum', 'Recur'];

        filters.forEach((f, i) => {
            const btn = this.scene.add.text(x - w / 2 + 30 + (i * 55), filterY, f.substring(0, 4), Theme.getTextStyle('small', { fontStyle: i === 0 ? 'bold' : 'normal' }))
                .setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerdown', () => this.setFilter(f));
            this.container.add(btn);
            this.filterButtons.push({ text: btn, name: f });
        });

        // Search/Dropdown Placeholder
        const dropdown = this.scene.add.rectangle(x + w / 2 - 40, filterY, 70, 20, 0xffffff).setStrokeStyle(1, Theme.hex(Theme.colors.border));
        this.container.add(dropdown);
        const searchText = this.scene.add.text(x + w / 2 - 40, filterY, 'Buscar...', { fontSize: '10px', color: '#999' }).setOrigin(0.5);
        this.container.add(searchText);

        // Grid Background
        const gridBg = this.scene.add.rectangle(x, y + 20, w, 320, 0x000000, 0.05);
        this.container.add(gridBg);

        // Grid Slots
        const cols = 5;
        const rows = 6;
        const slotSize = 45;
        const spacing = 5;

        const startX = x - (cols * (slotSize + spacing)) / 2 + (slotSize + spacing) / 2;
        const startY = (y + 20) - (rows * (slotSize + spacing)) / 2 + (slotSize + spacing) / 2;

        this.itemSlots = []; // Reset
        for (let i = 0; i < this.maxSlots; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            this.createInvSlot(i, startX + col * (slotSize + spacing), startY + row * (slotSize + spacing), slotSize);
        }

        // Kamas Display
        this.kamasText = this.scene.add.text(x, y + 200, '0 Kamas', Theme.getTextStyle('body', { fontSize: '16px', fontStyle: 'bold' }))
            .setOrigin(0.5);
        this.container.add(this.kamasText);
    }

    createInvSlot(index, x, y, size) {
        const slotContainer = this.scene.add.container(x, y);
        this.container.add(slotContainer);

        const bg = this.scene.add.graphics();
        const draw = (isActive) => {
            bg.clear();
            bg.fillStyle(isActive ? Theme.hex(Theme.colors.panelBgLight) : Theme.hex(Theme.colors.common), 1);
            bg.fillRoundedRect(-size / 2, -size / 2, size, size, 4);
            bg.lineStyle(1, Theme.hex(Theme.colors.border), 0.3);
            bg.strokeRoundedRect(-size / 2, -size / 2, size, size, 4);
        };
        draw(false);
        slotContainer.add(bg);

        const icon = this.scene.add.text(0, -2, '', { fontSize: '22px' }).setOrigin(0.5);
        slotContainer.add(icon);

        const qty = this.scene.add.text(size / 2 - 2, size / 2 - 2, '', {
            fontSize: '10px', color: '#ffffff', fontStyle: 'bold', stroke: '#000', strokeThickness: 2
        }).setOrigin(1, 1);
        slotContainer.add(qty);

        const zone = this.scene.add.zone(0, 0, size, size).setInteractive({ useHandCursor: true });

        zone.on('pointerdown', () => this.onSlotClick(index));
        zone.on('pointerover', () => {
            draw(true);
            const itemStack = this.getFilteredItems()[index];
            if (itemStack) {
                const item = ITEM_DATABASE[itemStack.itemId];
                if (item) this.showItemDescription(item);
            }
        });
        zone.on('pointerout', () => {
            draw(false);
            this.clearDescription();
        });

        slotContainer.add(zone);
        this.itemSlots.push({ container: slotContainer, bg, icon, qty, index });
    }

    // --- SECCIÓN 4: DESCRIPCIÓN ---
    createDescriptionSection(x, y, w, h) {
        // Container
        const bg = this.scene.add.graphics();
        bg.fillStyle(0x000000, 0.1);
        bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, Theme.ui.borderRadius);
        this.container.add(bg);

        // Text Objects
        this.descTitle = this.scene.add.text(x - w / 2 + 20, y - h / 2 + 20, 'Selecciona un objeto', Theme.getTextStyle('header', { fontSize: '16px' }));
        this.container.add(this.descTitle);

        this.descText = this.scene.add.text(x - w / 2 + 20, y - h / 2 + 50, 'Pasa el ratón por encima de un objeto para ver sus detalles.', Theme.getTextStyle('body', { wordWrap: { width: w - 40 } }));
        this.container.add(this.descText);
    }

    showItemDescription(item) {
        if (!item) return;
        this.descTitle.setText(item.name);
        // Construir descripción con stats
        let txt = item.description || '';
        if (item.stats) {
            txt += '\n\nEfectos:';
            Object.entries(item.stats).forEach(([k, v]) => {
                txt += `\n+${v} ${k.toUpperCase()}`;
            });
        }
        this.descText.setText(txt);
    }

    clearDescription() {
        this.descTitle.setText('Selecciona un objeto');
        this.descText.setText('Pasa el ratón por encima de un objeto para ver sus detalles.');
    }

    // --- LÓGICA DE FILTROS E INTERACCIÓN ---

    setFilter(filterName) {
        this.activeFilter = filterName;
        this.filterButtons.forEach(b => {
            b.text.setStyle({ fontStyle: b.name === filterName ? 'bold' : 'normal' });
            b.text.setColor(b.name === filterName ? Theme.colors.textPrimary : Theme.colors.textSecondary);
        });
        this.updateDisplay();
    }

    getFilteredItems() {
        if (this.activeFilter === 'Todo') return this.items;
        return this.items.filter(stack => {
            const item = ITEM_DATABASE[stack.itemId];
            if (!item) return false;
            // Simplificado para el filtro
            if (this.activeFilter === 'Equip') return ['weapon', 'armor', 'accessory', 'helmet', 'cape', 'amulet', 'boots', 'ring', 'belt'].includes(item.type);
            if (this.activeFilter === 'Consum') return item.type === 'consumable';
            if (this.activeFilter === 'Recur') return item.type === 'resource' || item.type === 'misc' || item.type === 'quest';
            return false;
        });
    }

    onSlotClick(slotIndex) {
        const filtered = this.getFilteredItems();
        const itemStack = filtered[slotIndex];
        if (itemStack) {
            const realIndex = this.items.indexOf(itemStack);
            if (realIndex !== -1) {
                this.useOrEquipItem(realIndex);
            }
        }
    }

    updateDisplay() {
        if (!this.player) return;
        if (this.kamasText) this.kamasText.setText(`${this.player.kamas || 0} Kamas`);

        const displayItems = this.getFilteredItems();

        for (let i = 0; i < this.maxSlots; i++) {
            const slot = this.itemSlots[i];
            if (!slot || !slot.icon || !slot.qty) continue;

            slot.icon.setText('');
            slot.qty.setText('');

            if (i < displayItems.length) {
                const itemStack = displayItems[i];
                if (itemStack) {
                    const item = ITEM_DATABASE[itemStack.itemId];
                    slot.icon.setText(item ? item.icon : '?');
                    slot.qty.setText(itemStack.quantity > 1 ? String(itemStack.quantity) : '');
                }
            }
        }

        Object.keys(this.equipped).forEach(key => {
            const itemId = this.equipped[key];
            const slotUI = this.equipSlots[key];
            if (!slotUI) return;

            if (itemId) {
                const item = ITEM_DATABASE[itemId];
                if (item) slotUI.icon.setText(item.icon);
                if (slotUI.placeholder) slotUI.placeholder.setVisible(false);
            } else {
                slotUI.icon.setText('');
                if (slotUI.placeholder) slotUI.placeholder.setVisible(true);
            }
        });

        // Save
        this.player.equippedItems = this.equipped;
    }

    useOrEquipItem(index) {
        const itemStack = this.items[index];
        if (!itemStack) return;
        const item = ITEM_DATABASE[itemStack.itemId];
        if (!item) return;

        if (['weapon', 'armor', 'accessory', 'helmet', 'cape', 'amulet', 'boots', 'ring', 'belt', 'shield'].includes(item.type)) {
            this.equipItem(itemStack.itemId, index);
        } else if (item.type === 'consumable') {
            this.consumeItem(itemStack.itemId, index);
        }
    }

    equipItem(itemId, fromInvIndex) {
        const item = ITEM_DATABASE[itemId];
        let targetSlot = item.slot;

        if (targetSlot === 'ring') {
            if (!this.equipped.ring1) targetSlot = 'ring1';
            else if (!this.equipped.ring2) targetSlot = 'ring2';
            else targetSlot = 'ring1';
        }
        if (targetSlot === 'dofus') {
            for (let i = 1; i <= 6; i++) {
                if (!this.equipped[`dofus${i}`]) {
                    targetSlot = `dofus${i}`;
                    break;
                }
            }
            if (targetSlot === 'dofus') targetSlot = 'dofus1';
        }

        const currentEquippedId = this.equipped[targetSlot];

        if (currentEquippedId) this.removeStats(currentEquippedId);
        this.applyStats(itemId);

        this.equipped[targetSlot] = itemId;

        this.removeItemAtIndex(fromInvIndex, 1);
        if (currentEquippedId) this.addItem(currentEquippedId, 1);

        this.updateDisplay();
        this.scene.events.emit('equipment-changed', this.player);
    }

    unequipSlot(slotKey) {
        const itemId = this.equipped[slotKey];
        if (!itemId) return;

        if (this.addItem(itemId, 1)) {
            this.equipped[slotKey] = null;
            this.removeStats(itemId);
            this.updateDisplay();
            this.scene.events.emit('equipment-changed', this.player);
        } else {
            console.log("Inventario lleno");
        }
    }

    applyStats(itemId) {
        const item = ITEM_DATABASE[itemId];
        if (!item || !item.stats) return;
        Object.entries(item.stats).forEach(([stat, val]) => {
            if (stat === 'vit') { this.player.stats.maxHp += val; this.player.stats.hp += val; }
            else if (this.player.stats.characteristics[stat] !== undefined) this.player.stats.characteristics[stat] += val;
        });
    }

    removeStats(itemId) {
        const item = ITEM_DATABASE[itemId];
        if (!item || !item.stats) return;
        Object.entries(item.stats).forEach(([stat, val]) => {
            if (stat === 'vit') { this.player.stats.maxHp -= val; }
            else if (this.player.stats.characteristics[stat] !== undefined) this.player.stats.characteristics[stat] -= val;
        });
    }

    addItem(itemId, quantity = 1) {
        const itemData = ITEM_DATABASE[itemId];
        if (!itemData) {
            console.warn('[Inventory] Unknown itemId:', itemId);
            return false;
        }
        if (itemData.stackable) {
            const existing = this.items.find(i => i.itemId === itemId);
            if (existing) { existing.quantity += quantity; this.updateDisplay(); return true; }
        }
        if (this.items.length < this.maxSlots) {
            this.items.push({ itemId, quantity });
            this.updateDisplay();
            return true;
        }
        return false;
    }

    removeItemAtIndex(index, quantity) {
        if (this.items[index]) {
            this.items[index].quantity -= quantity;
            if (this.items[index].quantity <= 0) this.items.splice(index, 1);
        }
    }

    consumeItem(itemId, index) {
        // Lógica de consumo
        this.removeItemAtIndex(index, 1);
        this.updateDisplay();
    }
}
