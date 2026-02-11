/**
 * InventoryManager.ts - Gestion de datos del inventario
 * Separado de la UI para mejor escalabilidad
 */

import { ITEM_DATABASE, type ItemDefinition } from '../core/ItemDatabase.js';
import { EventBus, GameEvents } from '../core/EventBus.js';

export interface InventoryEntry {
    itemId: string;
    quantity: number;
}

export class InventoryManager {
    private items: InventoryEntry[];
    private maxSlots: number;
    private equipment: Record<string, string | null>;
    private player: any;
    private equipSlotMapping: Record<string, string>;

    constructor() {
        // Items (array de { itemId, quantity })
        this.items = [];
        this.maxSlots = 20;

        // Equipamiento actual
        this.equipment = {
            weapon: null,
            helmet: null,
            armor: null,
            boots: null,
            ring: null,
            amulet: null
        };

        // Referencia al jugador (para aplicar stats)
        this.player = null;

        // Slots de equipamiento validos por tipo de item
        this.equipSlotMapping = {
            weapon: 'weapon',
            helmet: 'helmet',
            armor: 'armor',
            boots: 'boots',
            ring: 'ring',
            amulet: 'amulet'
        };
    }

    /**
     * Establece la referencia al jugador
     */
    setPlayer(player: any): void {
        this.player = player;
    }

    /**
     * Anade un item al inventario
     * @param itemId - ID del item
     * @param quantity - Cantidad a anadir
     * @returns True si se anadio correctamente
     */
    addItem(itemId: string, quantity: number = 1): boolean {
        const itemData = ITEM_DATABASE[itemId];
        if (!itemData) {
            console.warn(`[InventoryManager] Item desconocido: ${itemId}`);
            return false;
        }

        // Buscar si ya existe
        const existing = this.items.find(item => item.itemId === itemId);

        if (existing) {
            // Item stackeable - aumentar cantidad
            if (itemData.stackable !== false) {
                existing.quantity += quantity;
            } else {
                // No stackeable - anadir nuevo slot
                if (this.items.length < this.maxSlots) {
                    this.items.push({ itemId, quantity: 1 });
                } else {
                    console.log('[InventoryManager] Inventario lleno');
                    return false;
                }
            }
        } else {
            // Nuevo item
            if (this.items.length < this.maxSlots) {
                this.items.push({ itemId, quantity });
            } else {
                console.log('[InventoryManager] Inventario lleno');
                return false;
            }
        }

        console.log(`[InventoryManager] +${quantity} ${itemData.name}`);
        EventBus.emit(GameEvents.ITEM_ADDED, { itemId, quantity, item: itemData });
        return true;
    }

    /**
     * Remueve un item del inventario
     * @param itemId - ID del item
     * @param quantity - Cantidad a remover
     * @returns True si se removio correctamente
     */
    removeItem(itemId: string, quantity: number = 1): boolean {
        const index = this.items.findIndex(item => item.itemId === itemId);
        if (index === -1) return false;

        this.items[index].quantity -= quantity;

        if (this.items[index].quantity <= 0) {
            this.items.splice(index, 1);
        }

        const itemData = ITEM_DATABASE[itemId];
        EventBus.emit(GameEvents.ITEM_REMOVED, { itemId, quantity, item: itemData });
        return true;
    }

    /**
     * Obtiene la cantidad de un item
     */
    getItemCount(itemId: string): number {
        const item = this.items.find(i => i.itemId === itemId);
        return item ? item.quantity : 0;
    }

    /**
     * Verifica si tiene un item
     */
    hasItem(itemId: string, quantity: number = 1): boolean {
        return this.getItemCount(itemId) >= quantity;
    }

    /**
     * Usa un item consumible
     * @param itemId - ID del item a usar
     * @returns True si se uso correctamente
     */
    useItem(itemId: string): boolean {
        if (!this.hasItem(itemId)) return false;

        const itemData = ITEM_DATABASE[itemId];
        if (!itemData) return false;

        // Solo consumibles pueden ser "usados"
        if (itemData.type !== 'consumable') {
            console.log('[InventoryManager] Este item no es consumible');
            return false;
        }

        // Aplicar efecto
        this.applyItemEffect(itemData);

        // Consumir item
        this.removeItem(itemId, 1);

        EventBus.emit(GameEvents.ITEM_USED, { itemId, item: itemData });
        return true;
    }

    /**
     * Aplica el efecto de un item
     */
    applyItemEffect(itemData: ItemDefinition): void {
        if (!this.player) return;

        // Efectos de curacion
        if (itemData.effect?.heal) {
            const heal = itemData.effect.heal;
            this.player.heal(heal);
            console.log(`[InventoryManager] Curado ${heal} HP`);
        }

        // Efectos de mana/PA
        if (itemData.effect?.restorePA) {
            const pa = itemData.effect.restorePA;
            this.player.stats.currentPA = Math.min(
                this.player.stats.currentPA + pa,
                this.player.stats.pa
            );
            console.log(`[InventoryManager] Restaurado ${pa} PA`);
        }

        // Efectos de PM
        if (itemData.effect?.restorePM) {
            const pm = itemData.effect.restorePM;
            this.player.stats.currentPM = Math.min(
                this.player.stats.currentPM + pm,
                this.player.stats.pm
            );
            console.log(`[InventoryManager] Restaurado ${pm} PM`);
        }

        // Buffs temporales
        if (itemData.effect?.buff) {
            // TODO: Implementar sistema de buffs
            console.log(`[InventoryManager] Buff aplicado: ${JSON.stringify(itemData.effect.buff)}`);
        }
    }

    /**
     * Equipa un item en el slot correspondiente
     * @param itemId - ID del item a equipar
     * @returns True si se equipo correctamente
     */
    equipItem(itemId: string): boolean {
        const itemData = ITEM_DATABASE[itemId];
        if (!itemData) return false;

        const slotType = this.equipSlotMapping[itemData.type];
        if (!slotType) {
            console.log('[InventoryManager] Este item no es equipable');
            return false;
        }

        // Desequipar item actual si hay uno
        if (this.equipment[slotType]) {
            this.unequipSlot(slotType);
        }

        // Equipar nuevo
        this.equipment[slotType] = itemId;
        this.removeItem(itemId, 1);

        // Aplicar stats
        this.applyEquipmentStats(itemId);

        EventBus.emit(GameEvents.ITEM_EQUIPPED, { itemId, slot: slotType, item: itemData });
        console.log(`[InventoryManager] Equipado: ${itemData.name}`);
        return true;
    }

    /**
     * Desequipa un slot
     * @param slotType - Tipo de slot a desequipar
     * @returns True si se desequipo correctamente
     */
    unequipSlot(slotType: string): boolean {
        const itemId = this.equipment[slotType];
        if (!itemId) return false;

        // Devolverlo al inventario
        this.addItem(itemId, 1);

        // Remover stats
        this.removeEquipmentStats(itemId);

        this.equipment[slotType] = null;
        return true;
    }

    /**
     * Aplica stats del equipamiento al jugador
     */
    applyEquipmentStats(itemId: string): void {
        if (!this.player) return;

        const item = ITEM_DATABASE[itemId];
        if (!item?.stats) return;

        for (const [stat, value] of Object.entries(item.stats)) {
            if (this.player.stats.characteristics[stat] !== undefined) {
                this.player.stats.characteristics[stat] += value;
            } else if (this.player.stats[stat] !== undefined) {
                this.player.stats[stat] += value;
            }
        }

        // Recalcular stats derivados
        this.player.recalculateStats?.();
        EventBus.emit(GameEvents.PLAYER_STATS_CHANGED, this.player.stats);
    }

    /**
     * Remueve stats del equipamiento del jugador
     */
    removeEquipmentStats(itemId: string): void {
        if (!this.player) return;

        const item = ITEM_DATABASE[itemId];
        if (!item?.stats) return;

        for (const [stat, value] of Object.entries(item.stats)) {
            if (this.player.stats.characteristics[stat] !== undefined) {
                this.player.stats.characteristics[stat] -= value;
            } else if (this.player.stats[stat] !== undefined) {
                this.player.stats[stat] -= value;
            }
        }

        this.player.recalculateStats?.();
        EventBus.emit(GameEvents.PLAYER_STATS_CHANGED, this.player.stats);
    }

    /**
     * Calcula el bonus total de una stat por equipamiento
     */
    getTotalEquipBonus(stat: string): number {
        let total = 0;

        for (const itemId of Object.values(this.equipment)) {
            if (!itemId) continue;
            const item = ITEM_DATABASE[itemId];
            if (item?.stats?.[stat]) {
                total += item.stats[stat];
            }
        }

        return total;
    }

    /**
     * Obtiene el item equipado en un slot
     */
    getEquippedItem(slotType: string): ItemDefinition | null {
        const itemId = this.equipment[slotType];
        return itemId ? ITEM_DATABASE[itemId] : null;
    }

    /**
     * Serializa el inventario para guardado
     */
    serialize(): { items: InventoryEntry[]; equipment: Record<string, string | null> } {
        return {
            items: [...this.items],
            equipment: { ...this.equipment }
        };
    }

    /**
     * Carga datos del inventario
     */
    deserialize(data: { items?: InventoryEntry[]; equipment?: Record<string, string | null> }): void {
        if (data.items) this.items = data.items;
        if (data.equipment) this.equipment = data.equipment;

        // Reaplicar stats de equipamiento
        for (const itemId of Object.values(this.equipment)) {
            if (itemId) this.applyEquipmentStats(itemId);
        }
    }

    /**
     * Limpia el inventario
     */
    clear(): void {
        this.items = [];
        this.equipment = {
            weapon: null,
            helmet: null,
            armor: null,
            boots: null,
            ring: null,
            amulet: null
        };
    }
}

// Exportar instancia singleton para acceso global
export const inventoryManager = new InventoryManager();
