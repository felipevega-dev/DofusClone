/**
 * GameState.ts - Estado global del juego mejorado
 * Con validación, eventos y suscripción a cambios
 */

import type { CharacterData, GameSettings } from '../types/index.js';

/** Callback de suscripción a cambios de estado */
export type StateSubscriber = (oldState: string, newState: string) => void;

/** Tipo de desuscripción */
export type Unsubscribe = () => void;

/** Configuración de audio persistente */
export interface AudioSettings {
    masterVolume: number;
    musicVolume: number;
    sfxVolume: number;
    muted: boolean;
}

/** Configuración de teclas */
export interface KeyBindingsConfig {
    SPELL_1: string;
    SPELL_2: string;
    SPELL_3: string;
    SPELL_4: string;
    INVENTORY: string;
    STATS: string;
    SPELLBOOK: string;
    PAUSE: string;
    [key: string]: string;
}

/** Configuración guardada en localStorage */
interface SavedSettings {
    audioSettings: Partial<AudioSettings>;
    keyBindings: Partial<KeyBindingsConfig>;
}

// Estados del juego
export const GameState = {
    EXPLORATION: 'EXPLORATION',
    COMBAT: 'COMBAT',
    MENU: 'MENU',
    DIALOGUE: 'DIALOGUE',
    INVENTORY: 'INVENTORY',
    PAUSED: 'PAUSED'
} as const;

export type GameStateValue = typeof GameState[keyof typeof GameState];

// Transiciones válidas de estado
const VALID_TRANSITIONS: Record<string, string[]> = {
    [GameState.EXPLORATION]: [GameState.COMBAT, GameState.MENU, GameState.DIALOGUE, GameState.INVENTORY, GameState.PAUSED],
    [GameState.COMBAT]: [GameState.EXPLORATION, GameState.PAUSED],
    [GameState.MENU]: [GameState.EXPLORATION, GameState.COMBAT],
    [GameState.DIALOGUE]: [GameState.EXPLORATION, GameState.COMBAT],
    [GameState.INVENTORY]: [GameState.EXPLORATION, GameState.COMBAT],
    [GameState.PAUSED]: [GameState.EXPLORATION, GameState.COMBAT, GameState.MENU]
};

// Clase para manejar el estado del juego
class GameStateManager {
    private _currentState: string;
    private _previousState: string | null;
    private _subscribers: StateSubscriber[];

    public selectedCharacter: CharacterData | null;
    public audioSettings: AudioSettings;
    public keyBindings: KeyBindingsConfig;

    constructor() {
        this._currentState = GameState.EXPLORATION;
        this._previousState = null;
        this._subscribers = [];
        this.selectedCharacter = null;

        // Configuración persistente
        this.audioSettings = {
            masterVolume: 0.5,
            musicVolume: 0.3,
            sfxVolume: 0.6,
            muted: false
        };

        this.keyBindings = {
            SPELL_1: 'ONE',
            SPELL_2: 'TWO',
            SPELL_3: 'THREE',
            SPELL_4: 'FOUR',
            INVENTORY: 'I',
            STATS: 'P',
            SPELLBOOK: 'S',
            PAUSE: 'ESC'
        };

        // Cargar configuración guardada al iniciar
        this.loadSettings();
    }

    /** Getter público para acceder al estado actual como propiedad */
    get currentState(): string {
        return this._currentState;
    }

    /** Setter público (con validación) */
    set currentState(value: string) {
        this.setState(value, true);
    }

    getCurrentState(): string {
        return this._currentState;
    }

    getPreviousState(): string | null {
        return this._previousState;
    }

    /**
     * Cambia el estado del juego con validación
     * @param {string} newState - Nuevo estado
     * @param {boolean} force - Forzar cambio sin validación
     */
    setState(newState: string, force: boolean = false): boolean {
        // Validar que el nuevo estado existe
        if (!Object.values(GameState).includes(newState as GameStateValue)) {
            console.error(`[GameState] Estado inválido: ${newState}`);
            return false;
        }

        // Validar transición (a menos que sea forzada)
        if (!force && !this.isValidTransition(newState)) {
            console.warn(`[GameState] Transición inválida: ${this._currentState} -> ${newState}`);
            return false;
        }

        const oldState = this._currentState;
        this._previousState = oldState;
        this._currentState = newState;

        console.log(`[GameState] Cambio: ${oldState} -> ${newState}`);

        // Notificar a suscriptores
        this._notifySubscribers(oldState, newState);

        return true;
    }

    /**
     * Regresa al estado anterior
     */
    revertState(): boolean {
        if (this._previousState) {
            return this.setState(this._previousState, true);
        }
        return false;
    }

    /**
     * Verifica si una transición es válida
     */
    isValidTransition(newState: string): boolean {
        const validTargets = VALID_TRANSITIONS[this._currentState];
        return validTargets && validTargets.includes(newState);
    }

    /**
     * Verifica si estamos en un estado específico
     */
    isState(state: string): boolean {
        return this._currentState === state;
    }

    /**
     * Verifica si estamos en combate
     */
    isInCombat(): boolean {
        return this._currentState === GameState.COMBAT;
    }

    /**
     * Verifica si estamos explorando
     */
    isExploring(): boolean {
        return this._currentState === GameState.EXPLORATION;
    }

    /**
     * Suscribe una función a cambios de estado
     * @param {StateSubscriber} callback - Función (oldState, newState) => void
     * @returns {Unsubscribe} - Función para desuscribirse
     */
    subscribe(callback: StateSubscriber): Unsubscribe {
        this._subscribers.push(callback);

        // Retornar función para desuscribirse
        return () => {
            const idx = this._subscribers.indexOf(callback);
            if (idx > -1) {
                this._subscribers.splice(idx, 1);
            }
        };
    }

    /**
     * Notifica a todos los suscriptores de un cambio de estado
     */
    private _notifySubscribers(oldState: string, newState: string): void {
        for (const callback of this._subscribers) {
            try {
                callback(oldState, newState);
            } catch (error) {
                console.error('[GameState] Error en suscriptor:', error);
            }
        }
    }

    /**
     * Guarda la configuración en localStorage
     */
    saveSettings(): void {
        const settings: SavedSettings = {
            audioSettings: this.audioSettings,
            keyBindings: this.keyBindings
        };

        try {
            localStorage.setItem('gameSettings', JSON.stringify(settings));
            console.log('[GameState] Configuración guardada');
        } catch (error) {
            console.error('[GameState] Error guardando configuración:', error);
        }
    }

    /**
     * Carga la configuración desde localStorage
     */
    loadSettings(): void {
        try {
            const saved = localStorage.getItem('gameSettings');
            if (saved) {
                const settings: SavedSettings = JSON.parse(saved);
                this.audioSettings = { ...this.audioSettings, ...settings.audioSettings };
                this.keyBindings = { ...this.keyBindings, ...settings.keyBindings };
                console.log('[GameState] Configuración cargada');
            }
        } catch (error) {
            console.error('[GameState] Error cargando configuración:', error);
        }
    }

    /**
     * Reinicia el estado a valores por defecto
     */
    reset(): void {
        this._currentState = GameState.EXPLORATION;
        this._previousState = null;
        this.selectedCharacter = null;
    }
}

// Exportar instancia singleton
export const gameData = new GameStateManager();
