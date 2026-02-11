/**
 * GameConfig.ts - Configuración centralizada del juego
 * Todos los valores configurables en un solo lugar
 */

import type { Characteristics } from '../types/index.js';

/** Configuración base de una clase de personaje */
export interface ClassConfig {
    name: string;
    color: number;
    baseStats: Characteristics & { vit: number };
    description: string;
}

/** Estructura completa de la configuración del juego */
export interface GameConfigType {
    DEBUG: boolean;
    VERSION: string;
    grid: {
        tileWidth: number;
        tileHeight: number;
        defaultMapWidth: number;
        defaultMapHeight: number;
    };
    combat: {
        arenaWidth: number;
        arenaHeight: number;
        maxParticipants: number;
        maxSummons: number;
        preparationTime: number;
        turnTimeLimit: number;
        defaultPA: number;
        defaultPM: number;
    };
    player: {
        startLevel: number;
        maxLevel: number;
        baseHP: number;
        hpPerVit: number;
        basePA: number;
        basePM: number;
        moveSpeed: number;
        xpFormula: (level: number) => number;
    };
    classes: Record<string, ClassConfig>;
    enemy: {
        xpMultiplier: number;
        kamasMultiplier: number;
        dropRateBonus: number;
    };
    ui: {
        healthBarWidth: number;
        healthBarHeight: number;
        damageNumberDuration: number;
        fadeTransitionDuration: number;
        tooltipDelay: number;
    };
    audio: {
        defaultMasterVolume: number;
        defaultMusicVolume: number;
        defaultSfxVolume: number;
    };
    inventory: {
        maxSlots: number;
        equipmentSlots: string[];
    };
    world: {
        zoneTransitionDuration: number;
        enemyMoveInterval: number;
        enemyGroupMinSize: number;
        enemyGroupMaxSize: number;
    };
    [key: string]: any;
}

export const GameConfig: GameConfigType = {
    // --------------- GENERAL ---------------
    DEBUG: false,
    VERSION: '0.1.0',

    // --------------- GRID ---------------
    grid: {
        tileWidth: 64,
        tileHeight: 32,
        defaultMapWidth: 12,
        defaultMapHeight: 12
    },

    // --------------- COMBAT ---------------
    combat: {
        arenaWidth: 12,
        arenaHeight: 12,
        maxParticipants: 12,
        maxSummons: 4,
        preparationTime: 30,      // Segundos
        turnTimeLimit: 60,        // Segundos (0 = ilimitado)
        defaultPA: 6,
        defaultPM: 3
    },

    // --------------- PLAYER ---------------
    player: {
        startLevel: 1,
        maxLevel: 200,
        baseHP: 50,
        hpPerVit: 1,
        basePA: 6,
        basePM: 3,
        moveSpeed: 150,           // ms por tile
        xpFormula: (level: number): number => Math.floor(100 * Math.pow(1.2, level - 1))
    },

    // --------------- CLASSES ---------------
    classes: {
        warrior: {
            name: 'Guerrero',
            color: 0xcc4444,
            baseStats: { vit: 60, str: 20, int: 5, agi: 10, cha: 5, wis: 5 },
            description: 'Especialista en combate cuerpo a cuerpo.'
        },
        mage: {
            name: 'Mago',
            color: 0x4444cc,
            baseStats: { vit: 40, str: 5, int: 25, agi: 5, cha: 10, wis: 15 },
            description: 'Domina la magia elemental.'
        },
        archer: {
            name: 'Arquero',
            color: 0x44cc44,
            baseStats: { vit: 45, str: 10, int: 5, agi: 25, cha: 5, wis: 10 },
            description: 'Ataca desde la distancia con precisión.'
        },
        healer: {
            name: 'Curandero',
            color: 0xcccc44,
            baseStats: { vit: 50, str: 5, int: 15, agi: 5, cha: 10, wis: 25 },
            description: 'Mantiene al equipo con vida.'
        },
        summoner: {
            name: 'Invocador',
            color: 0xcc44cc,
            baseStats: { vit: 45, str: 5, int: 20, agi: 10, cha: 15, wis: 10 },
            description: 'Invoca criaturas para luchar.'
        }
    },

    // --------------- ENEMY ---------------
    enemy: {
        xpMultiplier: 1.0,
        kamasMultiplier: 1.0,
        dropRateBonus: 0
    },

    // --------------- UI ---------------
    ui: {
        healthBarWidth: 30,
        healthBarHeight: 4,
        damageNumberDuration: 1000,
        fadeTransitionDuration: 500,
        tooltipDelay: 300
    },

    // --------------- AUDIO ---------------
    audio: {
        defaultMasterVolume: 0.5,
        defaultMusicVolume: 0.3,
        defaultSfxVolume: 0.6
    },

    // --------------- INVENTORY ---------------
    inventory: {
        maxSlots: 20,
        equipmentSlots: ['weapon', 'helmet', 'armor', 'boots', 'ring', 'amulet']
    },

    // --------------- WORLD ---------------
    world: {
        zoneTransitionDuration: 500,
        enemyMoveInterval: 5000,      // ms entre movimientos
        enemyGroupMinSize: 1,
        enemyGroupMaxSize: 4
    }
};

/**
 * Obtiene un valor de configuración con path notación
 * @param {string} path - Ej: 'combat.turnTimeLimit'
 * @param {any} defaultValue - Valor por defecto si no existe
 */
export function getConfig(path: string, defaultValue: any = null): any {
    const keys: string[] = path.split('.');
    let value: any = GameConfig;

    for (const key of keys) {
        if (value && typeof value === 'object' && key in value) {
            value = value[key];
        } else {
            return defaultValue;
        }
    }

    return value;
}

/**
 * Sobrescribe un valor de configuración (para testing/mods)
 */
export function setConfig(path: string, value: any): void {
    const keys: string[] = path.split('.');
    let target: any = GameConfig;

    for (let i = 0; i < keys.length - 1; i++) {
        if (!(keys[i] in target)) {
            target[keys[i]] = {};
        }
        target = target[keys[i]];
    }

    target[keys[keys.length - 1]] = value;
}
