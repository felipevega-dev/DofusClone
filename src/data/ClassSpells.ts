/**
 * ClassSpells.ts - Definición de hechizos por clase
 * Sistema de desbloqueo progresivo por nivel
 */

import { Spell, Elements, AreaPatterns } from '../core/Spell.js';

// ============================================
// SISTEMA DE DESBLOQUEO POR NIVEL
// ============================================
export const SpellUnlockLevels: Record<number, number[]> = {
    1: [0, 1, 2],      // 3 hechizos base
    5: [3],            // +1 hechizo
    10: [4],           // +1 hechizo
    15: [5],           // +1 hechizo
    20: [6]            // +1 hechizo (ultimate)
};

// ============================================
// HECHIZOS DEL GUERRERO (WARRIOR)
// Elemento principal: Tierra (Fuerza)
// ============================================
export const WarriorSpells: Spell[] = [
    // Nivel 1 - Hechizos base
    new Spell({
        id: 'warrior_brutal_strike',
        name: 'Golpe Brutal',
        description: 'Un golpe devastador que inflige daño de tierra.',
        paCost: 3,
        minRange: 1,
        maxRange: 1,
        baseDamage: 25,
        element: Elements.EARTH,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x8B4513,
        icon: '⚔️'
    }),
    new Spell({
        id: 'warrior_provocation',
        name: 'Provocación',
        description: 'Atrae al enemigo 1 celda hacia ti.',
        paCost: 2,
        minRange: 1,
        maxRange: 3,
        baseDamage: 0,
        element: Elements.EARTH,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'pull', distance: 1 }],
        color: 0xFF6600,
        icon: '😤'
    }),
    new Spell({
        id: 'warrior_rock_shield',
        name: 'Escudo de Roca',
        description: 'Aumenta tus resistencias un 30% por 2 turnos.',
        paCost: 2,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.EARTH,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'buff', stat: 'resistance', amount: 30, duration: 2 }],
        color: 0x696969,
        icon: '🛡️'
    }),
    // Nivel 5
    new Spell({
        id: 'warrior_charge',
        name: 'Carga',
        description: 'Te lanzas hacia el enemigo y lo golpeas con fuerza.',
        paCost: 4,
        minRange: 2,
        maxRange: 4,
        baseDamage: 30,
        element: Elements.EARTH,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'teleport_to_target' }],
        color: 0xCD853F,
        icon: '🏃'
    }),
    // Nivel 10
    new Spell({
        id: 'warrior_earthquake',
        name: 'Terremoto',
        description: 'Sacudes la tierra, dañando a todos a tu alrededor.',
        paCost: 5,
        minRange: 0,
        maxRange: 0,
        baseDamage: 20,
        element: Elements.EARTH,
        areaPattern: AreaPatterns.CROSS,
        areaSize: 2,
        effects: [{ type: 'stun', duration: 1 }],
        color: 0x8B0000,
        icon: '🌍'
    }),
    // Nivel 15
    new Spell({
        id: 'warrior_fury',
        name: 'Furia Guerrera',
        description: 'Entras en furia, aumentando tu fuerza drásticamente.',
        paCost: 3,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.EARTH,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'buff', stat: 'str', amount: 50, duration: 3 }],
        color: 0xFF0000,
        icon: '💢'
    }),
    // Nivel 20 - Ultimate
    new Spell({
        id: 'warrior_execution',
        name: 'Ejecución',
        description: 'Golpe mortal que hace daño x2 si el objetivo tiene menos del 30% HP.',
        paCost: 6,
        minRange: 1,
        maxRange: 1,
        baseDamage: 60,
        element: Elements.EARTH,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'execute', threshold: 0.3, multiplier: 2 }],
        color: 0x4B0082,
        icon: '💀'
    })
];

// ============================================
// HECHIZOS DEL MAGO (MAGE)
// Elemento principal: Fuego (Inteligencia)
// ============================================
export const MageSpells: Spell[] = [
    // Nivel 1 - Hechizos base
    new Spell({
        id: 'mage_fireball',
        name: 'Bola de Fuego',
        description: 'Lanza una bola de fuego que inflige daño de fuego.',
        paCost: 4,
        minRange: 1,
        maxRange: 6,
        baseDamage: 20,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.SINGLE,
        color: 0xFF4444,
        icon: '🔥'
    }),
    new Spell({
        id: 'mage_arcane_shield',
        name: 'Escudo Arcano',
        description: 'Crea un escudo mágico que absorbe 30 de daño.',
        paCost: 2,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'shield', amount: 30 }],
        color: 0x9932CC,
        icon: '🔮'
    }),
    new Spell({
        id: 'mage_minor_heal',
        name: 'Curación Menor',
        description: 'Restaura puntos de vida a un aliado o a ti mismo.',
        paCost: 3,
        minRange: 0,
        maxRange: 4,
        baseHeal: 25,
        element: Elements.WATER,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x44FF44,
        icon: '💚'
    }),
    // Nivel 5
    new Spell({
        id: 'mage_meteor',
        name: 'Meteoro',
        description: 'Invoca un meteoro que impacta en área.',
        paCost: 5,
        minRange: 2,
        maxRange: 5,
        baseDamage: 35,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.CIRCLE,
        areaSize: 1,
        color: 0xFF6600,
        icon: '☄️'
    }),
    // Nivel 10
    new Spell({
        id: 'mage_transposition',
        name: 'Transposición',
        description: 'Intercambia tu posición con la del objetivo.',
        paCost: 3,
        minRange: 1,
        maxRange: 6,
        baseDamage: 0,
        element: Elements.AIR,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'swap' }],
        color: 0x88CCFF,
        icon: '🔄'
    }),
    // Nivel 15
    new Spell({
        id: 'mage_arcane_explosion',
        name: 'Explosión Arcana',
        description: 'Liberas una onda de energía mágica a tu alrededor.',
        paCost: 6,
        minRange: 0,
        maxRange: 0,
        baseDamage: 45,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.CIRCLE,
        areaSize: 2,
        color: 0xFF00FF,
        icon: '💥'
    }),
    // Nivel 20 - Ultimate
    new Spell({
        id: 'mage_fire_elemental',
        name: 'Invocación Elemental',
        description: 'Invoca un elemental de fuego que lucha a tu lado.',
        paCost: 5,
        minRange: 1,
        maxRange: 3,
        baseDamage: 0,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{
            type: 'summon',
            summonType: 'fire_elemental',
            hp: 40,
            damage: 15,
            pm: 3
        }],
        color: 0xFF4500,
        icon: '🔥👹'
    })
];

// ============================================
// HECHIZOS DEL ARQUERO (ARCHER)
// Elemento principal: Aire (Agilidad)
// ============================================
export const ArcherSpells: Spell[] = [
    // Nivel 1 - Hechizos base
    new Spell({
        id: 'archer_quick_arrow',
        name: 'Flecha Rápida',
        description: 'Dispara una flecha veloz que inflige daño de aire.',
        paCost: 3,
        minRange: 2,
        maxRange: 6,
        baseDamage: 18,
        element: Elements.AIR,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x87CEEB,
        icon: '🏹'
    }),
    new Spell({
        id: 'archer_poison_arrow',
        name: 'Flecha Venenosa',
        description: 'Dispara una flecha envenenada que causa daño continuo.',
        paCost: 4,
        minRange: 2,
        maxRange: 5,
        baseDamage: 12,
        element: Elements.WATER,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'poison', damage: 5, duration: 3 }],
        color: 0x32CD32,
        icon: '☠️'
    }),
    new Spell({
        id: 'archer_evasive_jump',
        name: 'Salto Evasivo',
        description: 'Aumenta tus PM este turno.',
        paCost: 2,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.AIR,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'buff', stat: 'pm', amount: 2, duration: 1 }],
        color: 0x00BFFF,
        icon: '💨'
    }),
    // Nivel 5
    new Spell({
        id: 'archer_arrow_rain',
        name: 'Lluvia de Flechas',
        description: 'Dispara múltiples flechas que caen en área.',
        paCost: 5,
        minRange: 3,
        maxRange: 7,
        baseDamage: 22,
        element: Elements.AIR,
        areaPattern: AreaPatterns.CIRCLE,
        areaSize: 1,
        color: 0x4169E1,
        icon: '🌧️🏹'
    }),
    // Nivel 10
    new Spell({
        id: 'archer_explosive_trap',
        name: 'Trampa Explosiva',
        description: 'Coloca una trampa que explota cuando un enemigo la pisa.',
        paCost: 3,
        minRange: 1,
        maxRange: 4,
        baseDamage: 0,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'trap', damage: 30, triggerType: 'step' }],
        color: 0xFFA500,
        icon: '💣'
    }),
    // Nivel 15
    new Spell({
        id: 'archer_hawk_eye',
        name: 'Ojo de Halcón',
        description: 'Aumenta el rango de todos tus hechizos.',
        paCost: 2,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.AIR,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'buff', stat: 'range', amount: 3, duration: 2 }],
        color: 0xFFD700,
        icon: '🦅'
    }),
    // Nivel 20 - Ultimate
    new Spell({
        id: 'archer_piercing_arrow',
        name: 'Flecha Perforante',
        description: 'Una flecha devastadora que ignora resistencias.',
        paCost: 6,
        minRange: 3,
        maxRange: 8,
        baseDamage: 55,
        element: Elements.AIR,
        areaPattern: AreaPatterns.LINE,
        areaSize: 1,
        effects: [{ type: 'ignore_resistance' }],
        color: 0xDC143C,
        icon: '⚡🏹'
    })
];

// ============================================
// FUNCIONES DE UTILIDAD
// ============================================

/**
 * Obtiene los hechizos disponibles para una clase y nivel
 * @param className - 'Warrior', 'Mage', o 'Archer'
 * @param level - Nivel actual del personaje
 * @returns Array de hechizos desbloqueados
 */
export function getSpellsForClass(className: string, level: number = 1): Spell[] {
    let classSpells: Spell[];

    switch (className) {
        case 'Warrior':
            classSpells = WarriorSpells;
            break;
        case 'Mage':
            classSpells = MageSpells;
            break;
        case 'Archer':
            classSpells = ArcherSpells;
            break;
        default:
            console.warn(`[ClassSpells] Clase desconocida: ${className}`);
            return [];
    }

    // Obtener índices de hechizos desbloqueados según nivel
    const unlockedIndices: number[] = [];
    for (const [unlockLevel, indices] of Object.entries(SpellUnlockLevels)) {
        if (level >= parseInt(unlockLevel)) {
            unlockedIndices.push(...indices);
        }
    }

    // Retornar hechizos desbloqueados
    return unlockedIndices.map(i => classSpells[i]).filter(s => s !== undefined);
}

/**
 * Obtiene los IDs de los hechizos iniciales para una clase
 * @param className - 'Warrior', 'Mage', o 'Archer'
 * @returns Array de IDs de hechizos iniciales
 */
export function getInitialSpellIds(className: string): string[] {
    const spells = getSpellsForClass(className, 1);
    return spells.map(s => s.id);
}

/**
 * Obtiene un hechizo por su ID
 * @param spellId - ID del hechizo
 * @returns El hechizo o null si no existe
 */
export function getSpellById(spellId: string): Spell | null {
    const allSpells = [...WarriorSpells, ...MageSpells, ...ArcherSpells];
    return allSpells.find(s => s.id === spellId) || null;
}

/**
 * Obtiene los nuevos hechizos desbloqueados al subir de nivel
 * @param className - 'Warrior', 'Mage', o 'Archer'
 * @param newLevel - Nuevo nivel alcanzado
 * @returns Array de nuevos hechizos desbloqueados
 */
export function getNewSpellsAtLevel(className: string, newLevel: number): Spell[] {
    let classSpells: Spell[];

    switch (className) {
        case 'Warrior':
            classSpells = WarriorSpells;
            break;
        case 'Mage':
            classSpells = MageSpells;
            break;
        case 'Archer':
            classSpells = ArcherSpells;
            break;
        default:
            return [];
    }

    const indices = SpellUnlockLevels[newLevel];
    if (!indices) return [];

    return indices.map(i => classSpells[i]).filter(s => s !== undefined);
}

/**
 * Calcula la experiencia necesaria para un nivel
 * @param level - Nivel objetivo
 * @returns XP necesaria para ese nivel
 */
export function getXpForLevel(level: number): number {
    // Fórmula: 100 * nivel^1.5
    return Math.floor(100 * Math.pow(level, 1.5));
}

/**
 * Calcula el nivel basado en la experiencia total
 * @param totalXp - Experiencia total acumulada
 * @returns Nivel correspondiente
 */
export function getLevelFromXp(totalXp: number): number {
    let level = 1;
    let xpNeeded = 0;

    while (xpNeeded <= totalXp && level < 200) {
        level++;
        xpNeeded += getXpForLevel(level);
    }

    return level - 1;
}
