/**
 * EnemyData.ts - Definiciones centralizadas de enemigos y sus variaciones
 */

export interface EnemyBaseStats {
    vit: number;
    pa: number;
    pm: number;
    str: number;
    int: number;
    agi: number;
    level: number;
    xp: number;
    kamas: number;
}

export interface EnemyAttack {
    damage: number;
    range: number;
}

export interface EnemyVisual {
    model: string;
    scale?: number;
    weapon?: string;
}

export interface EnemyVariation {
    id: string;
    name?: string;
    color?: number;
    stats?: Record<string, number>;
    attack?: Partial<EnemyAttack>;
    visual?: Partial<EnemyVisual>;
    gameplay?: Record<string, unknown>;
}

export interface EnemyTypeData {
    name: string;
    baseStats: EnemyBaseStats;
    attack: EnemyAttack;
    visual: EnemyVisual;
    variations: EnemyVariation[];
    gameplay?: Record<string, unknown>;
    color?: number;
}

export interface EnemyConfig {
    type: string;
    id: string;
    name: string;
    stats: Record<string, number>;
    attack: EnemyAttack;
    visual: EnemyVisual;
    gameplay: Record<string, unknown>;
    color: number;
}

export const ENEMY_DATA: Record<string, EnemyTypeData> = {
    // === GOBLINS ===
    goblin: {
        name: 'Goblin',
        baseStats: {
            vit: 30, pa: 4, pm: 3,
            str: 10, int: 0, agi: 5,
            level: 1, xp: 15, kamas: 5
        },
        attack: { damage: 8, range: 1 },
        visual: { model: 'humanoid', scale: 0.8 },
        variations: [
            {
                id: 'goblin_scout',
                name: 'Goblin Explorador',
                color: 0x66aa44, // Verde claro
                stats: { pm: 4, agi: 10 },
                visual: { model: 'humanoid', weapon: 'dagger' }
            },
            {
                id: 'goblin_warrior',
                name: 'Goblin Guerrero',
                color: 0x448822, // Verde oscuro
                stats: { vit: 45, str: 15, level: 2 },
                visual: { model: 'humanoid', weapon: 'sword' }
            },
            {
                id: 'goblin_shaman',
                name: 'Goblin Chamán',
                color: 0x88aa22, // Verde amarillento
                stats: { vit: 25, int: 15, pa: 5, level: 3 },
                gameplay: { ai: 'caster' },
                visual: { model: 'humanoid', weapon: 'staff' }
            }
        ]
    },

    // === KOBOLDS ===
    kobold: {
        name: 'Kobold',
        baseStats: {
            vit: 20, pa: 4, pm: 4,
            str: 8, int: 2, agi: 8,
            level: 2, xp: 12, kamas: 3
        },
        attack: { damage: 7, range: 1 },
        visual: { model: 'humanoid', scale: 0.7 },
        variations: [
            {
                id: 'kobold_scavenger',
                name: 'Kobold Carroñero',
                color: 0xaa7744,
            },
            {
                id: 'kobold_miner',
                name: 'Kobold Minero',
                color: 0x886633,
                stats: { str: 12 },
                visual: { weapon: 'pickaxe' }
            }
        ]
    },

    // === SKELETONS ===
    skeleton: {
        name: 'Esqueleto',
        baseStats: {
            vit: 40, pa: 5, pm: 3,
            str: 12, int: 0, agi: 3,
            level: 3, xp: 25, kamas: 8
        },
        attack: { damage: 12, range: 1 },
        visual: { model: 'humanoid', scale: 1.0 },
        variations: [
            {
                id: 'skeleton_warrior',
                name: 'Esqueleto Guerrero',
                color: 0xdddddd, // Blanco hueso
                visual: { model: 'skeleton' }
            },
            {
                id: 'skeleton_archer',
                name: 'Esqueleto Arquero',
                color: 0xcccccc,
                stats: { str: 10, agi: 20, range: 4 },
                attack: { damage: 10, range: 4 },
                visual: { model: 'skeleton_archer' } // Podría usar modelo skeleton pero con arco
            }
        ]
    },

    // === WOLVES ===
    wolf: {
        name: 'Lobo',
        baseStats: {
            vit: 25, pa: 4, pm: 5,
            str: 15, int: 0, agi: 15,
            level: 2, xp: 20, kamas: 0
        },
        attack: { damage: 10, range: 1 },
        visual: { model: 'beast', scale: 1.0 },
        variations: [
            {
                id: 'wolf_gray',
                name: 'Lobo Gris',
                color: 0x888888,
            },
            {
                id: 'wolf_black',
                name: 'Lobo Negro',
                color: 0x333333,
                stats: { vit: 35, str: 18, level: 3 }
            },
            {
                id: 'wolf_alpha',
                name: 'Lobo Alfa',
                color: 0xaaaaaa, // Blanco/Gris
                stats: { vit: 60, str: 25, pa: 6, level: 5 },
                visual: { scale: 1.3 } // Más grande
            }
        ]
    },

    // === ORCS ===
    orc: {
        name: 'Orco',
        baseStats: {
            vit: 60, pa: 5, pm: 3,
            str: 20, int: 2, agi: 2,
            level: 5, xp: 40, kamas: 15
        },
        attack: { damage: 18, range: 1 },
        visual: { model: 'humanoid', scale: 1.2 },
        variations: [
            {
                id: 'orc_grunt',
                name: 'Orco Bruto',
                color: 0x55aa55, // Verde clásico
            },
            {
                id: 'orc_berserker',
                name: 'Orco Berserker',
                color: 0xaa4444, // Rojizo
                stats: { str: 30, vit: 50, pa: 6, level: 6 },
                attack: { damage: 25 }
            }
        ]
    },

    // === SLIMES (NUEVO) ===
    slime: {
        name: 'Slime',
        baseStats: {
            vit: 20, pa: 3, pm: 2,
            str: 8, int: 5, agi: 2,
            level: 1, xp: 10, kamas: 2
        },
        attack: { damage: 6, range: 1 },
        visual: { model: 'slime', scale: 0.7 },
        variations: [
            {
                id: 'slime_blue',
                name: 'Slime Azul',
                color: 0x4444ff,
            },
            {
                id: 'slime_red',
                name: 'Slime Rojo',
                color: 0xff4444,
                stats: { str: 12, level: 2 },
                attack: { damage: 9 }
            },
            {
                id: 'slime_green',
                name: 'Slime Verde',
                color: 0x44ff44,
                stats: { vit: 30, level: 2 }
            }
        ]
    }
};

/**
 * Obtiene una variacion especifica o una aleatoria de un tipo
 */
export function getEnemyConfig(typeId: string, variationId: string | null = null): EnemyConfig | null {
    const base = ENEMY_DATA[typeId];
    if (!base) return null;

    let variation: EnemyVariation | undefined;
    if (variationId) {
        variation = base.variations.find(v => v.id === variationId);
    } else {
        // Random
        variation = base.variations[Math.floor(Math.random() * base.variations.length)];
    }

    if (!variation) variation = base.variations[0];

    // Merge recursivo simplificado (solo 1 nivel de profundidad para stats/visual)
    const config: EnemyConfig = {
        type: typeId,
        id: variation.id,
        name: variation.name || base.name,
        stats: { ...base.baseStats, ...(variation.stats || {}) },
        attack: { ...base.attack, ...(variation.attack || {}) },
        visual: { ...base.visual, ...(variation.visual || {}) },
        gameplay: { ...(base.gameplay || {}), ...(variation.gameplay || {}) },
        color: variation.color || base.color || 0xffffff
    };

    return config;
}
