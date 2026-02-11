/**
 * ItemDatabase.ts - Base de datos de items
 * Separado para evitar dependencias circulares
 */

export interface ItemEffectPayload {
    type?: string;
    stat?: string;
    amount?: number;
    heal?: number;
    restorePA?: number;
    restorePM?: number;
    buff?: unknown;
}

export interface ItemDefinition {
    id: string;
    name: string;
    description?: string;
    icon: string;
    type: string;
    slot?: string;
    stats?: Record<string, number>;
    price?: number;
    sellPrice?: number;
    stackable?: boolean;
    maxStack?: number;
    effect?: ItemEffectPayload;
}

export const ITEM_DATABASE: Record<string, ItemDefinition> = {
    // === POCIONES ===
    healingPotion: {
        id: 'healingPotion',
        name: 'Poción de Vida',
        description: 'Restaura 30 HP',
        icon: '🧪',
        type: 'consumable',
        effect: { type: 'heal', amount: 30 },
        price: 50,
        stackable: true,
        maxStack: 10
    },
    majorHealingPotion: {
        id: 'majorHealingPotion',
        name: 'Poción de Vida Mayor',
        description: 'Restaura 60 HP',
        icon: '⚗️',
        type: 'consumable',
        effect: { type: 'heal', amount: 60 },
        price: 120,
        stackable: true,
        maxStack: 10
    },
    manaPotion: {
        id: 'manaPotion',
        name: 'Poción de PA',
        description: 'Restaura 2 PA en combate',
        icon: '💧',
        type: 'consumable',
        effect: { type: 'restorePA', amount: 2 },
        price: 75,
        stackable: true,
        maxStack: 10
    },
    strengthElixir: {
        id: 'strengthElixir',
        name: 'Elixir de Fuerza',
        description: '+5 STR permanente',
        icon: '💪',
        type: 'consumable',
        effect: { type: 'statBoost', stat: 'str', amount: 5 },
        price: 500,
        stackable: false
    },
    intelligenceElixir: {
        id: 'intelligenceElixir',
        name: 'Elixir de Inteligencia',
        description: '+5 INT permanente',
        icon: '🧠',
        type: 'consumable',
        effect: { type: 'statBoost', stat: 'int', amount: 5 },
        price: 500,
        stackable: false
    },

    // === ARMAS ===
    basicSword: {
        id: 'basicSword',
        name: 'Espada Básica',
        description: '+5 ATK',
        icon: '🗡️',
        type: 'weapon',
        slot: 'weapon',
        stats: { attackDamage: 5 },
        price: 200
    },
    ironSword: {
        id: 'ironSword',
        name: 'Espada de Hierro',
        description: '+10 ATK',
        icon: '⚔️',
        type: 'weapon',
        slot: 'weapon',
        stats: { attackDamage: 10 },
        price: 450
    },
    fireStaff: {
        id: 'fireStaff',
        name: 'Bastón de Fuego',
        description: '+8 INT, +3 ATK',
        icon: '🔥',
        type: 'weapon',
        slot: 'weapon',
        stats: { int: 8, attackDamage: 3 },
        price: 550
    },
    assassinDagger: {
        id: 'assassinDagger',
        name: 'Daga de Asesino',
        description: '+7 ATK, +5 AGI',
        icon: '🔪',
        type: 'weapon',
        slot: 'weapon',
        stats: { attackDamage: 7, agi: 5 },
        price: 400
    },

    // === ARMADURAS ===
    leatherArmor: {
        id: 'leatherArmor',
        name: 'Armadura de Cuero',
        description: '+10 VIT',
        icon: '🛡️',
        type: 'armor',
        slot: 'body',
        stats: { vit: 10 },
        price: 300
    },
    chainmail: {
        id: 'chainmail',
        name: 'Cota de Malla',
        description: '+20 VIT',
        icon: '🦺',
        type: 'armor',
        slot: 'body',
        stats: { vit: 20 },
        price: 600
    },
    mageRobe: {
        id: 'mageRobe',
        name: 'Túnica de Mago',
        description: '+10 INT, +5 WIS',
        icon: '🧥',
        type: 'armor',
        slot: 'body',
        stats: { int: 10, wis: 5 },
        price: 500
    },

    // === ACCESORIOS ===
    magicRing: {
        id: 'magicRing',
        name: 'Anillo Mágico',
        description: '+5 INT, +5 WIS',
        icon: '💍',
        type: 'accessory',
        slot: 'ring',
        stats: { int: 5, wis: 5 },
        price: 400
    },
    strengthRing: {
        id: 'strengthRing',
        name: 'Anillo de Fuerza',
        description: '+8 STR',
        icon: '💎',
        type: 'accessory',
        slot: 'ring',
        stats: { str: 8 },
        price: 350
    },
    agilityRing: {
        id: 'agilityRing',
        name: 'Anillo de Agilidad',
        description: '+8 AGI',
        icon: '🌀',
        type: 'accessory',
        slot: 'ring',
        stats: { agi: 8 },
        price: 350
    },

    // === MISCELÁNEOS ===
    goldCoin: {
        id: 'goldCoin',
        name: 'Moneda de Oro',
        description: 'Vender por 10 Kamas',
        icon: '🪙',
        type: 'misc',
        sellPrice: 10,
        stackable: true,
        maxStack: 99
    },
    bossKey: {
        id: 'bossKey',
        name: 'Llave del Jefe',
        description: 'Permite acceder a la guarida del Boss',
        icon: '🗝️',
        type: 'quest',
        stackable: false
    },
    // === RECURSOS (NUEVO) ===
    ironOre: {
        id: 'ironOre',
        name: 'Mineral de Hierro',
        description: 'Mineral bruto. Usado para forjar.',
        icon: '🪨',
        type: 'resource',
        price: 15,
        stackable: true,
        maxStack: 99
    },
    woodLog: {
        id: 'woodLog',
        name: 'Madera de Fresno',
        description: 'Tronco de madera común.',
        icon: '🪵',
        type: 'resource',
        price: 10,
        stackable: true,
        maxStack: 99
    },
    wheat: {
        id: 'wheat',
        name: 'Trigo',
        description: 'Cereal dorado. Base para pan.',
        icon: '🌾',
        type: 'resource',
        price: 5,
        stackable: true,
        maxStack: 99
    },
    magicDust: {
        id: 'magicDust',
        name: 'Polvo Mágico',
        description: 'Residuo de un ser mágico.',
        icon: '✨',
        type: 'resource',
        price: 25,
        stackable: true,
        maxStack: 99
    },
    gobballWool: {
        id: 'gobballWool',
        name: 'Lana de Jalató',
        description: 'Suave y blanca.',
        icon: '🐑',
        type: 'resource',
        price: 20,
        stackable: true,
        maxStack: 99
    },

    // === EQUIPAMIENTO AVANZADO (SETS) ===
    // Set Jalató (Fuerza/Inteligencia)
    gobballHat: {
        id: 'gobballHat',
        name: 'Sombrero de Jalató',
        description: '+15 INT, +15 STR',
        icon: '🧢',
        type: 'helmet',
        slot: 'helmet',
        stats: { int: 15, str: 15 },
        price: 800
    },
    gobballCape: {
        id: 'gobballCape',
        name: 'Capa de Jalató',
        description: '+10 VIT, +5 WIS',
        icon: '🧥',
        type: 'cape',
        slot: 'cape',
        stats: { vit: 10, wis: 5 },
        price: 700
    },
    gobballAmulet: {
        id: 'gobballAmulet',
        name: 'Amuleto de Jalató',
        description: '+10 INT',
        icon: '📿',
        type: 'amulet',
        slot: 'amulet',
        stats: { int: 10 },
        price: 600
    },
    // Set Aventurero (Stats balanceados)
    adventurerHat: {
        id: 'adventurerHat',
        name: 'Sombrero Aventurero',
        description: '+2 a todo',
        icon: '🤠',
        type: 'helmet',
        slot: 'helmet',
        stats: { str: 2, int: 2, agi: 2, cha: 2, wis: 2, vit: 5 },
        price: 300
    },
    adventurerCape: {
        id: 'adventurerCape',
        name: 'Capa Aventurera',
        description: '+2 a todo',
        icon: '🧣',
        type: 'cape',
        slot: 'cape',
        stats: { str: 2, int: 2, agi: 2, cha: 2, wis: 2, vit: 5 },
        price: 300
    },
    adventurerBoots: {
        id: 'adventurerBoots',
        name: 'Botas de Aventurero',
        description: '+5 VIT, +2 AGI',
        icon: '👢',
        type: 'boots',
        slot: 'boots',
        stats: { vit: 5, agi: 2 },
        price: 250
    },
    smallRing: {
        id: 'smallRing',
        name: 'Anillo Pequeño',
        description: '+1 DMG',
        icon: '💍',
        type: 'accessory',
        slot: 'ring',
        stats: { str: 1 },
        price: 100
    }
};
