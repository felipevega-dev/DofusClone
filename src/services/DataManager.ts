/**
 * DataManager.js - Servicio central de gestión de datos
 * 
 * Responsabilidades:
 * 1. Cargar datos estáticos (JSON) de items y spells
 * 2. Cargar datos de usuario desde Firebase (solo referencias)
 * 3. "Cruzar" los datos para obtener objetos completos
 * 4. Proveer una API unificada para acceder a datos del juego
 */

import { firebaseService } from './FirebaseService.js';
import { EventBus, GameEvents } from '../core/EventBus.js';
import type { ItemConfig, SpellConfig } from '../types/index.js';

interface InventoryRef {
    itemId: string;
    quantity: number;
}

interface SpellRef {
    id?: string;
}

class DataManagerClass {
    itemsDatabase: Record<string, ItemConfig>;
    spellsDatabase: Record<string, SpellConfig>;
    userData: any;
    characterData: any;
    isLoaded: boolean;
    isUserDataLoaded: boolean;
    cache: {
        inventory: (ItemConfig & { quantity: number })[];
        equipment: Record<string, ItemConfig | null>;
        spells: SpellConfig[];
        equippedSpells: SpellConfig[];
    };

    constructor() {
        // Datos estáticos (cargados desde JSON)
        this.itemsDatabase = {};
        this.spellsDatabase = {};

        // Datos de usuario (cargados desde Firebase)
        this.userData = null;
        this.characterData = null;

        // Estado de carga
        this.isLoaded = false;
        this.isUserDataLoaded = false;

        // Caché de datos procesados
        this.cache = {
            inventory: [],       // Items completos (referencia + datos estáticos)
            equipment: {},       // Equipment completos
            spells: [],          // Spells desbloqueados con datos completos
            equippedSpells: []   // Spells en la quickbar
        };
    }

    // ==================== CARGA DE DATOS ESTÁTICOS ====================

    /**
     * Carga los archivos JSON de datos estáticos
     * Debe llamarse al inicio del juego (en Preload o similar)
     */
    async loadStaticData(): Promise<boolean> {
        try {
            // Cargar items.json
            const itemsResponse = await fetch('./src/data/items.json');
            if (itemsResponse.ok) {
                this.itemsDatabase = await itemsResponse.json();
                console.log(`[DataManager] Cargados ${Object.keys(this.itemsDatabase).length} items`);
            } else {
                console.warn('[DataManager] No se pudo cargar items.json');
            }

            // Cargar spells.json
            const spellsResponse = await fetch('./src/data/spells.json');
            if (spellsResponse.ok) {
                this.spellsDatabase = await spellsResponse.json();
                console.log(`[DataManager] Cargados ${Object.keys(this.spellsDatabase).length} spells`);
            } else {
                console.warn('[DataManager] No se pudo cargar spells.json');
            }

            this.isLoaded = true;
            EventBus.emit(GameEvents.STATIC_DATA_LOADED);
            return true;
        } catch (error) {
            console.error('[DataManager] Error cargando datos estáticos:', error);
            return false;
        }
    }

    /**
     * Alternativa: Cargar datos estáticos con Phaser Loader
     * Usar si los JSON ya están cargados en el cache de Phaser
     */
    loadFromPhaserCache(scene: any): void {
        if (scene.cache.json.exists('items')) {
            this.itemsDatabase = scene.cache.json.get('items');
        }
        if (scene.cache.json.exists('spells')) {
            this.spellsDatabase = scene.cache.json.get('spells');
        }
        this.isLoaded = true;
    }

    // ==================== CARGA DE DATOS DE USUARIO ====================

    /**
     * Carga los datos del usuario desde Firebase
     * @param {string} characterId - ID del personaje seleccionado
     */
    async loadUserData(characterId: string): Promise<boolean> {
        if (!firebaseService.isAuthenticated()) {
            console.warn('[DataManager] Usuario no autenticado');
            return false;
        }

        try {
            const userId = firebaseService.auth.currentUser.uid;

            // Cargar datos del personaje
            this.characterData = await firebaseService.loadCharacter(userId, characterId);

            if (!this.characterData) {
                console.warn('[DataManager] No se encontró el personaje');
                return false;
            }

            this.isUserDataLoaded = true;

            // Procesar y cachear datos
            this.processUserData();

            EventBus.emit(GameEvents.USER_DATA_LOADED, this.characterData);
            console.log('[DataManager] Datos de usuario cargados:', this.characterData.name);

            return true;
        } catch (error) {
            console.error('[DataManager] Error cargando datos de usuario:', error);
            return false;
        }
    }

    /**
     * Procesa los datos del usuario y los cruza con datos estáticos
     */
    processUserData(): void {
        if (!this.characterData) return;

        // Procesar inventario (array de IDs → array de objetos completos)
        this.cache.inventory = this.resolveItemReferences(
            this.characterData.inventory || []
        );

        // Procesar equipamiento (objeto de IDs → objeto de datos completos)
        this.cache.equipment = this.resolveEquipmentReferences(
            this.characterData.equipment || {}
        );

        // Procesar spells desbloqueados
        this.cache.spells = this.resolveSpellReferences(
            this.characterData.unlockedSpells || []
        );

        // Procesar spells equipados en quickbar
        this.cache.equippedSpells = this.resolveSpellReferences(
            this.characterData.equippedSpells || []
        );

        console.log('[DataManager] Datos procesados:', {
            inventory: this.cache.inventory.length,
            spells: this.cache.spells.length
        });
    }

    // ==================== RESOLUCIÓN DE REFERENCIAS ====================

    /**
     * Convierte array de {itemId, quantity} en array con datos completos
     */
    resolveItemReferences(inventoryRefs: InventoryRef[]): (ItemConfig & { quantity: number })[] {
        return inventoryRefs.map(ref => {
            const staticData = this.itemsDatabase[ref.itemId];
            if (!staticData) {
                console.warn(`[DataManager] Item no encontrado: ${ref.itemId}`);
                return null;
            }
            return {
                ...staticData,          // Datos estáticos (nombre, stats, sprite)
                quantity: ref.quantity  // Dato de usuario (cantidad)
            };
        }).filter(item => item !== null);
    }

    /**
     * Convierte objeto de equipment {slot: itemId} en {slot: itemData}
     */
    resolveEquipmentReferences(equipmentRefs: Record<string, string | null>): Record<string, ItemConfig | null> {
        const resolved = {};
        for (const [slot, itemId] of Object.entries(equipmentRefs)) {
            if (itemId) {
                const staticData = this.itemsDatabase[itemId];
                resolved[slot] = staticData || null;
            } else {
                resolved[slot] = null;
            }
        }
        return resolved;
    }

    /**
     * Convierte array de spell IDs en array de spell data
     */
    resolveSpellReferences(spellIds: string[]): SpellConfig[] {
        return spellIds.map(spellId => {
            const staticData = this.spellsDatabase[spellId];
            if (!staticData) {
                console.warn(`[DataManager] Spell no encontrado: ${spellId}`);
                return null;
            }
            return { ...staticData };
        }).filter(spell => spell !== null);
    }

    // ==================== GETTERS DE DATOS ====================

    /**
     * Obtiene un item por ID
     */
    getItem(itemId: string): ItemConfig | null {
        return this.itemsDatabase[itemId] || null;
    }

    /**
     * Obtiene un spell por ID
     */
    getSpell(spellId: string): SpellConfig | null {
        return this.spellsDatabase[spellId] || null;
    }

    /**
     * Obtiene el inventario procesado del usuario
     */
    getInventory(): (ItemConfig & { quantity: number })[] {
        return this.cache.inventory;
    }

    /**
     * Obtiene el equipamiento procesado del usuario
     */
    getEquipment(): Record<string, ItemConfig | null> {
        return this.cache.equipment;
    }

    /**
     * Obtiene los spells desbloqueados del usuario
     */
    getUnlockedSpells(): SpellConfig[] {
        return this.cache.spells;
    }

    /**
     * Obtiene los spells equipados en la quickbar
     */
    getEquippedSpells(): SpellConfig[] {
        return this.cache.equippedSpells;
    }

    /**
     * Obtiene los kamas del usuario
     */
    getKamas(): number {
        return this.characterData?.kamas || 0;
    }

    /**
     * Obtiene las stats del usuario
     */
    getStats(): any {
        return this.characterData?.stats || null;
    }

    /**
     * Obtiene el mapa actual del usuario
     */
    getCurrentMap(): { x: number; y: number } {
        return this.characterData?.currentMap || { x: 1, y: 1 };
    }

    // ==================== MODIFICACIÓN DE DATOS ====================

    /**
     * Añade un item al inventario del usuario
     * @param {string} itemId - ID del item
     * @param {number} quantity - Cantidad a añadir
     */
    async addItem(itemId: string, quantity: number = 1): Promise<boolean> {
        if (!this.characterData) return false;

        // Verificar que el item existe en la base de datos
        if (!this.itemsDatabase[itemId]) {
            console.warn(`[DataManager] Item desconocido: ${itemId}`);
            return false;
        }

        // Actualizar datos locales
        const inventory = this.characterData.inventory || [];
        const existing = inventory.find(i => i.itemId === itemId);

        if (existing) {
            existing.quantity += quantity;
        } else {
            inventory.push({ itemId, quantity });
        }

        this.characterData.inventory = inventory;
        this.processUserData();  // Actualizar caché

        // Persistir en Firebase
        await this.saveCharacterData();

        EventBus.emit(GameEvents.ITEM_ADDED, { itemId, quantity });
        return true;
    }

    /**
     * Remueve un item del inventario
     */
    async removeItem(itemId: string, quantity: number = 1): Promise<boolean> {
        if (!this.characterData) return false;

        const inventory = this.characterData.inventory || [];
        const idx = inventory.findIndex(i => i.itemId === itemId);

        if (idx === -1) return false;

        inventory[idx].quantity -= quantity;
        if (inventory[idx].quantity <= 0) {
            inventory.splice(idx, 1);
        }

        this.characterData.inventory = inventory;
        this.processUserData();

        await this.saveCharacterData();

        EventBus.emit(GameEvents.ITEM_REMOVED, { itemId, quantity });
        return true;
    }

    /**
     * Equipa un item
     */
    async equipItem(itemId: string, slot: string): Promise<boolean> {
        if (!this.characterData) return false;

        const item = this.itemsDatabase[itemId];
        if (!item) return false;

        // Desequipar item actual si hay uno
        const currentEquipped = this.characterData.equipment?.[slot];
        if (currentEquipped) {
            await this.unequipItem(slot);
        }

        // Remover del inventario
        await this.removeItem(itemId, 1);

        // Equipar
        if (!this.characterData.equipment) {
            this.characterData.equipment = {};
        }
        this.characterData.equipment[slot] = itemId;

        this.processUserData();
        await this.saveCharacterData();

        EventBus.emit(GameEvents.ITEM_EQUIPPED, { itemId, slot });
        return true;
    }

    /**
     * Desequipa un item
     */
    async unequipItem(slot: string): Promise<boolean> {
        if (!this.characterData?.equipment?.[slot]) return false;

        const itemId = this.characterData.equipment[slot];

        // Devolver al inventario
        await this.addItem(itemId, 1);

        // Limpiar slot
        this.characterData.equipment[slot] = null;

        this.processUserData();
        await this.saveCharacterData();

        return true;
    }

    /**
     * Actualiza los kamas
     */
    async setKamas(amount: number): Promise<void> {
        if (!this.characterData) return;
        this.characterData.kamas = amount;
        await this.saveCharacterData();
    }

    /**
     * Actualiza las stats
     */
    async updateStats(stats: Record<string, unknown>): Promise<void> {
        if (!this.characterData) return;
        this.characterData.stats = { ...this.characterData.stats, ...stats };
        await this.saveCharacterData();
    }

    /**
     * Actualiza el mapa actual
     */
    async setCurrentMap(x: number, y: number): Promise<void> {
        if (!this.characterData) return;
        this.characterData.currentMap = { x, y };
        await this.saveCharacterData();
    }

    /**
     * Guarda los datos del personaje en Firebase
     */
    async saveCharacterData(): Promise<void> {
        if (!this.characterData || !firebaseService.isAuthenticated()) return;

        try {
            const userId = firebaseService.auth.currentUser.uid;
            await firebaseService.saveCharacter(userId, this.characterData);
            console.log('[DataManager] Datos guardados');
        } catch (error) {
            console.error('[DataManager] Error guardando datos:', error);
        }
    }

    // ==================== UTILIDADES ====================

    /**
     * Obtiene todos los items de un tipo específico
     */
    getItemsByType(type: string): ItemConfig[] {
        return Object.values(this.itemsDatabase).filter(item => item.type === type);
    }

    /**
     * Obtiene todos los spells de una clase
     */
    getSpellsByClass(className: string): SpellConfig[] {
        return Object.values(this.spellsDatabase).filter(spell => spell.class === className);
    }

    /**
     * Obtiene spells disponibles según nivel del personaje
     */
    getAvailableSpells(className: string, level: number): SpellConfig[] {
        return this.getSpellsByClass(className).filter(spell =>
            spell.unlockLevel <= level
        );
    }

    /**
     * Verifica si el usuario tiene un item
     */
    hasItem(itemId: string, quantity: number = 1): boolean {
        const item = this.cache.inventory.find(i => i.id === itemId);
        return item ? item.quantity >= quantity : false;
    }

    /**
     * Limpia los datos de usuario (al cerrar sesión)
     */
    clearUserData(): void {
        this.userData = null;
        this.characterData = null;
        this.isUserDataLoaded = false;
        this.cache = {
            inventory: [],
            equipment: {},
            spells: [],
            equippedSpells: []
        };
    }
}

// Exportar instancia singleton
export const DataManager = new DataManagerClass();
