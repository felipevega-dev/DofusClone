/**
 * ClassSpells.ts - Definición de hechizos por clase
 * Sistema de desbloqueo progresivo por nivel
 */

import { Spell, Elements, AreaPatterns } from '../core/Spell.js';

// ============================================
// SISTEMA DE DESBLOQUEO POR NIVEL
// ============================================
export const SpellUnlockLevels: Record<number, number[]> = {
    1: [0, 1, 2],
    3: [3],
    6: [4],
    9: [5],
    13: [6],
    17: [7],
    21: [8],
    26: [9],
    31: [10],
    36: [11],
    42: [12],
    48: [13],
    54: [14],
    60: [15],
    70: [16],
    80: [17],
    90: [18],
    100: [19]
};

// ============================================
// HECHIZOS DEL GUERRERO (WARRIOR)
// Elemento principal: Tierra (Fuerza)
// ============================================
export const WarriorSpells: Spell[] = [
    new Spell({
        id: 'yopuka_presion',
        name: 'Presion',
        description: 'Ataque basico de bajo coste.',
        paCost: 3,
        minRange: 1,
        maxRange: 1,
        baseDamage: 13,
        element: Elements.EARTH,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x8B4513,
        icon: '⚔️'
    }),
    new Spell({
        id: 'yopuka_salto',
        name: 'Salto',
        description: 'Te teletransportas a una celda cercana.',
        paCost: 3,
        minRange: 0,
        maxRange: 4,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.SINGLE,
        requiresLineOfSight: false,
        effects: [{ type: 'teleport' }],
        color: 0x88CCFF,
        icon: '🌀'
    }),
    new Spell({
        id: 'yopuka_intimidacion',
        name: 'Intimidacion',
        description: 'Empuja al objetivo hasta 4 celdas.',
        paCost: 3,
        minRange: 1,
        maxRange: 1,
        baseDamage: 8,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'push', distance: 4 }],
        color: 0xFF6600,
        icon: '💥'
    }),
    new Spell({
        id: 'yopuka_compulsion',
        name: 'Compulsion',
        description: 'Aumenta tus danos fijos.',
        paCost: 2,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.EARTH,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'buff', stat: 'fixedDamage', amount: 15, duration: 3 }],
        color: 0xAA8844,
        icon: '💪'
    }),
    new Spell({
        id: 'yopuka_espada_divina',
        name: 'Espada Divina',
        description: 'Dano en zona (cruz) y boost de danos.',
        paCost: 4,
        minRange: 1,
        maxRange: 1,
        baseDamage: 12,
        element: Elements.AIR,
        areaPattern: AreaPatterns.CROSS,
        areaSize: 1,
        color: 0x66CCFF,
        icon: '✨'
    }),
    new Spell({
        id: 'yopuka_espada_del_destino',
        name: 'Espada del Destino',
        description: 'Dano en linea de corto alcance.',
        paCost: 4,
        minRange: 1,
        maxRange: 3,
        baseDamage: 21,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.LINE,
        areaSize: 1,
        color: 0xFF8844,
        icon: '🔥'
    }),
    new Spell({
        id: 'yopuka_guia_espiritual',
        name: 'Guia Espiritual',
        description: 'Aumenta danos a aliados.',
        paCost: 2,
        minRange: 0,
        maxRange: 2,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.CROSS,
        areaSize: 1,
        effects: [{ type: 'buff', stat: 'str', amount: 10, duration: 2 }],
        color: 0xCCCC99,
        icon: '📜'
    }),
    new Spell({
        id: 'yopuka_amplificacion',
        name: 'Amplificacion',
        description: 'Aumenta danos fijos (1 PA).',
        paCost: 1,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'buff', stat: 'fixedDamage', amount: 8, duration: 2 }],
        color: 0xFFD700,
        icon: '📈'
    }),
    new Spell({
        id: 'yopuka_espada_destructora',
        name: 'Espada Destructora',
        description: 'Dano en linea y reduce criticos.',
        paCost: 4,
        minRange: 1,
        maxRange: 3,
        baseDamage: 21,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.LINE,
        areaSize: 1,
        color: 0xFF5500,
        icon: '🗡️'
    }),
    new Spell({
        id: 'yopuka_corte',
        name: 'Corte',
        description: 'Quita PM en linea.',
        paCost: 3,
        minRange: 1,
        maxRange: 3,
        baseDamage: 11,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.LINE,
        areaSize: 1,
        color: 0xCC3300,
        icon: '✂️'
    }),
    new Spell({
        id: 'yopuka_soplido',
        name: 'Soplido',
        description: 'Mueve objetivos en zona (cruz).',
        paCost: 2,
        minRange: 1,
        maxRange: 1,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.CROSS,
        areaSize: 1,
        effects: [{ type: 'push', distance: 2 }],
        color: 0xCCCCCC,
        icon: '🌬️'
    }),
    new Spell({
        id: 'yopuka_vitalidad',
        name: 'Vitalidad',
        description: 'Aumenta la vida temporalmente.',
        paCost: 2,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'buff', stat: 'vit', amount: 30, duration: 3 }],
        color: 0x44FF44,
        icon: '❤️'
    }),
    new Spell({
        id: 'yopuka_espada_de_juicio',
        name: 'Espada de Juicio',
        description: 'Dano a distancia media.',
        paCost: 4,
        minRange: 2,
        maxRange: 5,
        baseDamage: 20,
        element: Elements.AIR,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x66AAFF,
        icon: '⚖️'
    }),
    new Spell({
        id: 'yopuka_potencia',
        name: 'Potencia',
        description: 'Aumenta enormemente el % danos.',
        paCost: 3,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'buff', stat: 'str', amount: 40, duration: 3 }],
        color: 0xFFD700,
        icon: '🚀'
    }),
    new Spell({
        id: 'yopuka_mutilacion',
        name: 'Mutilacion',
        description: 'Aumenta danos a cambio de vida.',
        paCost: 2,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'buff', stat: 'str', amount: 50, duration: 2 }],
        color: 0xAA0000,
        icon: '🩸'
    }),
    new Spell({
        id: 'yopuka_tempestad',
        name: 'Tempestad de Potencia',
        description: 'El hechizo rey de inteligencia.',
        paCost: 3,
        minRange: 1,
        maxRange: 4,
        baseDamage: 24,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.SINGLE,
        color: 0xFF6600,
        icon: '🌋'
    }),
    new Spell({
        id: 'yopuka_espada_celeste',
        name: 'Espada Celeste',
        description: 'Dano en zona de circulo.',
        paCost: 5,
        minRange: 1,
        maxRange: 3,
        baseDamage: 29,
        element: Elements.AIR,
        areaPattern: AreaPatterns.CIRCLE,
        areaSize: 2,
        color: 0x99CCFF,
        icon: '☁️'
    }),
    new Spell({
        id: 'yopuka_concentracion',
        name: 'Concentracion',
        description: 'Dano alto solo a enemigos cuerpo a cuerpo.',
        paCost: 4,
        minRange: 1,
        maxRange: 1,
        baseDamage: 19,
        element: Elements.EARTH,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x996633,
        icon: '🎯'
    }),
    new Spell({
        id: 'yopuka_espada_yopuka',
        name: 'Espada de Yopuka',
        description: 'Dano masivo en zona de cruz.',
        paCost: 6,
        minRange: 1,
        maxRange: 2,
        baseDamage: 36,
        element: Elements.EARTH,
        areaPattern: AreaPatterns.CROSS,
        areaSize: 2,
        color: 0x8B4513,
        icon: '🟥'
    }),
    new Spell({
        id: 'yopuka_ira',
        name: 'Ira de Yopuka',
        description: 'Dano extremo al cuarto turno.',
        paCost: 7,
        minRange: 1,
        maxRange: 1,
        baseDamage: 125,
        element: Elements.EARTH,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x4B0082,
        icon: '💀'
    })
];

// ============================================
// HECHIZOS DEL MAGO (MAGE)
// Elemento principal: Fuego (Inteligencia)
// ============================================
export const MageSpells: Spell[] = [
    new Spell({
        id: 'xelor_ralentizacion',
        name: 'Ralentizacion',
        description: 'Quita hasta 3 PA (bajo coste).',
        paCost: 1,
        minRange: 1,
        maxRange: 4,
        baseDamage: 2,
        element: Elements.WATER,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x44AAFF,
        icon: '⏳'
    }),
    new Spell({
        id: 'xelor_aguja',
        name: 'Aguja',
        description: 'Ataque de larga distancia.',
        paCost: 3,
        minRange: 2,
        maxRange: 6,
        baseDamage: 13,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.SINGLE,
        color: 0xFF6666,
        icon: '📌'
    }),
    new Spell({
        id: 'xelor_rayo_oscuro',
        name: 'Rayo Oscuro',
        description: 'Dano en linea con buen alcance.',
        paCost: 4,
        minRange: 2,
        maxRange: 7,
        baseDamage: 16,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.LINE,
        areaSize: 1,
        color: 0xCC4444,
        icon: '⚡'
    }),
    new Spell({
        id: 'xelor_congelacion',
        name: 'Congelacion',
        description: 'Quita PA y hace poco dano.',
        paCost: 2,
        minRange: 1,
        maxRange: 4,
        baseDamage: 6,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.SINGLE,
        color: 0xFF9999,
        icon: '❄️'
    }),
    new Spell({
        id: 'xelor_reloj_arena',
        name: 'Reloj de Arena',
        description: 'Quita 1 PA (alcance modificable).',
        paCost: 3,
        minRange: 2,
        maxRange: 6,
        baseDamage: 8,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.SINGLE,
        color: 0xFFCC66,
        icon: '⌛'
    }),
    new Spell({
        id: 'xelor_rayo_aguja',
        name: 'Rayo de Aguja',
        description: 'Devuelve parte de los danos recibidos.',
        paCost: 2,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'buff', stat: 'resistance', amount: 10, duration: 2 }],
        color: 0xCCCCCC,
        icon: '🧷'
    }),
    new Spell({
        id: 'xelor_teletransportacion',
        name: 'Teletransportacion',
        description: 'Se mueve a gran distancia.',
        paCost: 3,
        minRange: 0,
        maxRange: 6,
        baseDamage: 0,
        element: Elements.AIR,
        areaPattern: AreaPatterns.SINGLE,
        requiresLineOfSight: false,
        effects: [{ type: 'teleport' }],
        color: 0x88CCFF,
        icon: '🌀'
    }),
    new Spell({
        id: 'xelor_ceguera',
        name: 'Ceguera',
        description: 'Quita PA en zona.',
        paCost: 3,
        minRange: 1,
        maxRange: 4,
        baseDamage: 9,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.CROSS,
        areaSize: 1,
        color: 0xAAAAAA,
        icon: '🙈'
    }),
    new Spell({
        id: 'xelor_huida',
        name: 'Huida',
        description: 'Se mueve 1 casilla por 1 PA.',
        paCost: 1,
        minRange: 0,
        maxRange: 1,
        baseDamage: 0,
        element: Elements.AIR,
        areaPattern: AreaPatterns.SINGLE,
        requiresLineOfSight: false,
        effects: [{ type: 'teleport' }],
        color: 0x99CCFF,
        icon: '🏃'
    }),
    new Spell({
        id: 'xelor_borrosidad',
        name: 'Borrosidad',
        description: 'Quita y da PA a todos en zona.',
        paCost: 2,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.CIRCLE,
        areaSize: 2,
        color: 0xBBBBBB,
        icon: '🌫️'
    }),
    new Spell({
        id: 'xelor_esfera',
        name: 'Esfera de Xelor',
        description: 'Invoca un dial que quita esquiva de PA.',
        paCost: 4,
        minRange: 1,
        maxRange: 3,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'summon', summonType: 'xelor_dial', hp: 30, damage: 5, pm: 2 }],
        color: 0xDDDDDD,
        icon: '🔔'
    }),
    new Spell({
        id: 'xelor_proteccion_cegadora',
        name: 'Proteccion Cegadora',
        description: 'Aumenta reenvio de danos y sabiduria.',
        paCost: 3,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'buff', stat: 'wis', amount: 20, duration: 3 }],
        color: 0xCCCCFF,
        icon: '🛡️'
    }),
    new Spell({
        id: 'xelor_desmotivacion',
        name: 'Desmotivacion',
        description: 'Reduce la resistencia a la perdida de PA.',
        paCost: 2,
        minRange: 1,
        maxRange: 4,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x999999,
        icon: '😵'
    }),
    new Spell({
        id: 'xelor_marchitacion',
        name: 'Marchitacion',
        description: 'Ataque de aire de bajo coste.',
        paCost: 2,
        minRange: 1,
        maxRange: 4,
        baseDamage: 13,
        element: Elements.AIR,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x66CCFF,
        icon: '🍃'
    }),
    new Spell({
        id: 'xelor_devocion',
        name: 'Devocion',
        description: 'Otorga 2 PA en zona de cruz.',
        paCost: 3,
        minRange: 0,
        maxRange: 2,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.CROSS,
        areaSize: 1,
        effects: [{ type: 'buff', stat: 'pa', amount: 1, duration: 1 }],
        color: 0xFFD700,
        icon: '✨'
    }),
    new Spell({
        id: 'xelor_golpe',
        name: 'Golpe de Xelor',
        description: 'Dano masivo de tierra.',
        paCost: 5,
        minRange: 1,
        maxRange: 2,
        baseDamage: 28,
        element: Elements.EARTH,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x8B4513,
        icon: '🪨'
    }),
    new Spell({
        id: 'xelor_momificacion',
        name: 'Momificacion',
        description: 'Reduce danos recibidos y da potencia.',
        paCost: 3,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'buff', stat: 'str', amount: 20, duration: 2 }],
        color: 0xCCCC99,
        icon: '🧱'
    }),
    new Spell({
        id: 'xelor_reloj',
        name: 'Reloj',
        description: 'Roba 1 PA al objetivo.',
        paCost: 4,
        minRange: 2,
        maxRange: 5,
        baseDamage: 25,
        element: Elements.WATER,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x44AAFF,
        icon: '🕰️'
    }),
    new Spell({
        id: 'xelor_polvo_temporal',
        name: 'Polvo Temporal',
        description: 'Dano en zona (circulo).',
        paCost: 5,
        minRange: 2,
        maxRange: 5,
        baseDamage: 22,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.CIRCLE,
        areaSize: 2,
        color: 0xFF8844,
        icon: '💫'
    }),
    new Spell({
        id: 'xelor_esfera_ultima',
        name: 'Esfera de Xelor',
        description: 'Invoca esfera que quita PA global.',
        paCost: 5,
        minRange: 1,
        maxRange: 3,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'summon', summonType: 'xelor_orb', hp: 35, damage: 7, pm: 2 }],
        color: 0xDDDDDD,
        icon: '🔮'
    })
];

// ============================================
// HECHIZOS DEL ARQUERO (ARCHER)
// Elemento principal: Aire (Agilidad)
// ============================================
export const ArcherSpells: Spell[] = [
    new Spell({
        id: 'ocra_flecha_magica',
        name: 'Flecha Magica',
        description: 'Roba alcance (1 a 2).',
        paCost: 3,
        minRange: 2,
        maxRange: 6,
        baseDamage: 17,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.SINGLE,
        color: 0xFF6666,
        icon: '🏹'
    }),
    new Spell({
        id: 'ocra_flecha_retroceso',
        name: 'Flecha de Retroceso',
        description: 'Empuja 3 casillas.',
        paCost: 3,
        minRange: 2,
        maxRange: 6,
        baseDamage: 19,
        element: Elements.AIR,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'push', distance: 3 }],
        color: 0x66CCFF,
        icon: '↩️'
    }),
    new Spell({
        id: 'ocra_flecha_buscadora',
        name: 'Flecha Buscadora',
        description: 'No necesita linea de vision (2 PA).',
        paCost: 2,
        minRange: 2,
        maxRange: 5,
        baseDamage: 11,
        element: Elements.EARTH,
        areaPattern: AreaPatterns.SINGLE,
        requiresLineOfSight: false,
        color: 0x8B4513,
        icon: '🎯'
    }),
    new Spell({
        id: 'ocra_flecha_flamigera',
        name: 'Flecha Flamigera',
        description: 'Dano en linea y empuja 1 casilla.',
        paCost: 3,
        minRange: 2,
        maxRange: 6,
        baseDamage: 17,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.LINE,
        areaSize: 1,
        effects: [{ type: 'push', distance: 1 }],
        color: 0xFF8844,
        icon: '🔥'
    }),
    new Spell({
        id: 'ocra_flecha_helada',
        name: 'Flecha Helada',
        description: 'Quita 2 PA.',
        paCost: 2,
        minRange: 2,
        maxRange: 6,
        baseDamage: 8,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x99CCFF,
        icon: '❄️'
    }),
    new Spell({
        id: 'ocra_disparo_lejano',
        name: 'Disparo Lejano',
        description: 'Aumenta el alcance (+5).',
        paCost: 2,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'buff', stat: 'range', amount: 3, duration: 3 }],
        color: 0xFFD700,
        icon: '📡'
    }),
    new Spell({
        id: 'ocra_flecha_expiacion',
        name: 'Flecha de Expiacion',
        description: 'Dano alto y estado pesado.',
        paCost: 4,
        minRange: 3,
        maxRange: 7,
        baseDamage: 28,
        element: Elements.WATER,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x44AAFF,
        icon: '⚖️'
    }),
    new Spell({
        id: 'ocra_ojo_de_topo',
        name: 'Ojo de Topo',
        description: 'Roba vida en zona y quita alcance.',
        paCost: 4,
        minRange: 2,
        maxRange: 6,
        baseDamage: 13,
        element: Elements.WATER,
        areaPattern: AreaPatterns.CIRCLE,
        areaSize: 1,
        color: 0x66CCFF,
        icon: '👁️'
    }),
    new Spell({
        id: 'ocra_flecha_inmovilizadora',
        name: 'Flecha Inmovilizadora',
        description: 'Roba 1 PM (2 PA).',
        paCost: 2,
        minRange: 2,
        maxRange: 6,
        baseDamage: 5,
        element: Elements.WATER,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x44AAFF,
        icon: '🧊'
    }),
    new Spell({
        id: 'ocra_flecha_castigadora',
        name: 'Flecha Castigadora',
        description: 'Dano masivo cada 2 turnos.',
        paCost: 4,
        minRange: 3,
        maxRange: 7,
        baseDamage: 35,
        element: Elements.EARTH,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x996633,
        icon: '💥'
    }),
    new Spell({
        id: 'ocra_disparo_critico',
        name: 'Disparo Critico',
        description: 'Aumenta % de golpes criticos.',
        paCost: 2,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'buff', stat: 'agi', amount: 10, duration: 3 }],
        color: 0xFFD700,
        icon: '✨'
    }),
    new Spell({
        id: 'ocra_disparo_potente',
        name: 'Disparo Potente',
        description: 'Aumenta % danos (potencia).',
        paCost: 2,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'buff', stat: 'str', amount: 15, duration: 3 }],
        color: 0xFFD700,
        icon: '💪'
    }),
    new Spell({
        id: 'ocra_flecha_acosadora',
        name: 'Flecha Acosadora',
        description: 'Sin linea de vision (3 PA).',
        paCost: 3,
        minRange: 2,
        maxRange: 6,
        baseDamage: 14,
        element: Elements.AIR,
        areaPattern: AreaPatterns.SINGLE,
        requiresLineOfSight: false,
        color: 0x66CCFF,
        icon: '🏹'
    }),
    new Spell({
        id: 'ocra_flecha_azotadora',
        name: 'Flecha Azotadora',
        description: 'Quita 2 PM ineludibles.',
        paCost: 3,
        minRange: 2,
        maxRange: 6,
        baseDamage: 14,
        element: Elements.EARTH,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x8B4513,
        icon: '🪓'
    }),
    new Spell({
        id: 'ocra_ojo_de_lince',
        name: 'Ojo de Lince',
        description: 'Aumenta alcance en zona.',
        paCost: 2,
        minRange: 0,
        maxRange: 3,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.CROSS,
        areaSize: 1,
        effects: [{ type: 'buff', stat: 'range', amount: 2, duration: 2 }],
        color: 0xFFD700,
        icon: '🦅'
    }),
    new Spell({
        id: 'ocra_flecha_destructora',
        name: 'Flecha Destructora',
        description: 'Reduce los danos del enemigo.',
        paCost: 4,
        minRange: 2,
        maxRange: 6,
        baseDamage: 29,
        element: Elements.EARTH,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x996633,
        icon: '🧨'
    }),
    new Spell({
        id: 'ocra_flecha_absorbente',
        name: 'Flecha Absorbente',
        description: 'Roba vida (50% del dano).',
        paCost: 4,
        minRange: 2,
        maxRange: 6,
        baseDamage: 26,
        element: Elements.AIR,
        areaPattern: AreaPatterns.SINGLE,
        color: 0x66CCFF,
        icon: '🩹'
    }),
    new Spell({
        id: 'ocra_flecha_ralentizante',
        name: 'Flecha Ralentizante',
        description: 'Quita PA en zona (circulo).',
        paCost: 4,
        minRange: 2,
        maxRange: 6,
        baseDamage: 26,
        element: Elements.WATER,
        areaPattern: AreaPatterns.CIRCLE,
        areaSize: 1,
        color: 0x44AAFF,
        icon: '🐢'
    }),
    new Spell({
        id: 'ocra_flecha_explosiva',
        name: 'Flecha Explosiva',
        description: 'Dano masivo en zona (circulo).',
        paCost: 5,
        minRange: 3,
        maxRange: 7,
        baseDamage: 28,
        element: Elements.FIRE,
        areaPattern: AreaPatterns.CIRCLE,
        areaSize: 2,
        color: 0xFF8844,
        icon: '💥'
    }),
    new Spell({
        id: 'ocra_dominio_arco',
        name: 'Dominio del Arco',
        description: 'Aumenta danos fijos.',
        paCost: 3,
        minRange: 0,
        maxRange: 0,
        baseDamage: 0,
        element: Elements.NEUTRAL,
        areaPattern: AreaPatterns.SINGLE,
        effects: [{ type: 'buff', stat: 'str', amount: 12, duration: 3 }],
        color: 0xFFD700,
        icon: '🏹'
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
