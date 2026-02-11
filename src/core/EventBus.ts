/**
 * EventBus.ts - Sistema centralizado de eventos
 * Permite comunicacion desacoplada entre componentes del juego
 */

export type EventCallback = (data?: any) => void;

class EventBusClass {
    private _listeners: Map<string, EventCallback[]>;
    private _onceListeners: Map<string, EventCallback[]>;
    private _debugMode: boolean;

    constructor() {
        this._listeners = new Map();
        this._onceListeners = new Map();

        // Para debugging
        this._debugMode = false;
    }

    /**
     * Suscribe a un evento
     * @param event - Nombre del evento
     * @param callback - Funcion a ejecutar
     * @returns Funcion para desuscribirse
     */
    on(event: string, callback: EventCallback): () => void {
        if (!this._listeners.has(event)) {
            this._listeners.set(event, []);
        }
        this._listeners.get(event)!.push(callback);

        // Retornar funcion de desuscripcion
        return () => this.off(event, callback);
    }

    /**
     * Suscribe a un evento una sola vez
     * @param event - Nombre del evento
     * @param callback - Funcion a ejecutar
     */
    once(event: string, callback: EventCallback): void {
        if (!this._onceListeners.has(event)) {
            this._onceListeners.set(event, []);
        }
        this._onceListeners.get(event)!.push(callback);
    }

    /**
     * Desuscribe de un evento
     * @param event - Nombre del evento
     * @param callback - Funcion a remover
     */
    off(event: string, callback: EventCallback): void {
        if (this._listeners.has(event)) {
            const listeners = this._listeners.get(event)!;
            const idx = listeners.indexOf(callback);
            if (idx > -1) {
                listeners.splice(idx, 1);
            }
        }

        if (this._onceListeners.has(event)) {
            const listeners = this._onceListeners.get(event)!;
            const idx = listeners.indexOf(callback);
            if (idx > -1) {
                listeners.splice(idx, 1);
            }
        }
    }

    /**
     * Emite un evento
     * @param event - Nombre del evento
     * @param data - Datos a pasar a los listeners
     */
    emit(event: string, data: any = null): void {
        if (this._debugMode) {
            console.log(`[EventBus] Emit: ${event}`, data);
        }

        // Ejecutar listeners permanentes
        if (this._listeners.has(event)) {
            for (const callback of this._listeners.get(event)!) {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`[EventBus] Error en listener de ${event}:`, error);
                }
            }
        }

        // Ejecutar y limpiar listeners "once"
        if (this._onceListeners.has(event)) {
            const listeners = this._onceListeners.get(event)!;
            this._onceListeners.set(event, []);

            for (const callback of listeners) {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`[EventBus] Error en listener once de ${event}:`, error);
                }
            }
        }
    }

    /**
     * Limpia todos los listeners de un evento
     * @param event - Nombre del evento
     */
    clear(event: string): void {
        this._listeners.delete(event);
        this._onceListeners.delete(event);
    }

    /**
     * Limpia todos los listeners
     */
    clearAll(): void {
        this._listeners.clear();
        this._onceListeners.clear();
    }

    /**
     * Activa o desactiva el modo debug
     * @param enabled - Estado del modo debug
     */
    setDebugMode(enabled: boolean): void {
        this._debugMode = enabled;
    }

    /**
     * Obtiene lista de eventos registrados (para debugging)
     */
    getRegisteredEvents(): string[] {
        const events = new Set([
            ...this._listeners.keys(),
            ...this._onceListeners.keys()
        ]);
        return Array.from(events);
    }

    /**
     * Obtiene cantidad de listeners para un evento
     */
    getListenerCount(event: string): number {
        let count = 0;
        if (this._listeners.has(event)) {
            count += this._listeners.get(event)!.length;
        }
        if (this._onceListeners.has(event)) {
            count += this._onceListeners.get(event)!.length;
        }
        return count;
    }
}

// Eventos predefinidos del juego (para autocompletado y documentacion)
export const GameEvents = {
    // Estado del juego
    STATE_CHANGED: 'state-changed',

    // Combate
    COMBAT_STARTED: 'combat-started',
    COMBAT_ENDED: 'combat-ended',
    COMBAT_PREPARED: 'combat-prepared',
    TURN_STARTED: 'turn-started',
    TURN_ENDED: 'turn-ended',
    ROUND_STARTED: 'round-started',

    // Jugador
    PLAYER_DAMAGED: 'player-damaged',
    PLAYER_HEALED: 'player-healed',
    PLAYER_LEVEL_UP: 'player-level-up',
    PLAYER_PA_CHANGED: 'player-pa-changed',
    PLAYER_PM_CHANGED: 'player-pm-changed',
    PLAYER_STATS_CHANGED: 'player-stats-changed',
    PLAYER_MOVED: 'player-moved',

    // Enemigos
    ENEMY_DAMAGED: 'enemy-damaged',
    ENEMY_DEFEATED: 'enemy-defeated',
    ENEMY_GROUP_CLICKED: 'enemy-group-clicked',

    // Hechizos
    SPELL_CAST: 'spell-cast',
    SPELL_SELECTED: 'spell-selected',
    SPELL_CANCELLED: 'spell-cancelled',
    SPELLS_CHANGED: 'spells-changed',

    // UI
    UI_VISIBLE: 'ui-visible',
    EXPLORATION_UI_VISIBLE: 'exploration-ui-visible',
    COMBAT_MESSAGE: 'combat-message',

    // Inventario
    ITEM_ADDED: 'item-added',
    ITEM_REMOVED: 'item-removed',
    ITEM_EQUIPPED: 'item-equipped',
    ITEM_USED: 'item-used',

    // Mundo
    ZONE_CHANGED: 'zone-changed',
    PORTAL_ENTERED: 'portal-entered',

    // NPC
    NPC_INTERACT: 'npc-interact',
    DIALOGUE_STARTED: 'dialogue-started',
    DIALOGUE_ENDED: 'dialogue-ended',
    SHOP_OPENED: 'shop-opened',

    // Invocaciones
    SUMMON_CREATED: 'summon-created',
    SUMMON_DESTROYED: 'summon-destroyed',

    // Buffs/Efectos
    EFFECT_APPLIED: 'effect-applied',
    EFFECT_REMOVED: 'effect-removed',

    // Datos
    STATIC_DATA_LOADED: 'static-data-loaded',
    USER_DATA_LOADED: 'user-data-loaded'
} as const;

export type GameEventName = typeof GameEvents[keyof typeof GameEvents];

// Exportar instancia singleton
export const EventBus = new EventBusClass();
