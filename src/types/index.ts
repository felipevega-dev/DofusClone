/**
 * types/index.ts - Interfaces y tipos compartidos del juego
 * Fuente única de verdad para las estructuras de datos
 */

// ==================== ENTIDADES ====================

export interface EntityStats {
    level: number;
    vit: number;
    pa: number;
    pm: number;
    currentPA: number;
    currentPM: number;
    hp: number;
    maxHp: number;
    characteristics: Characteristics;
    characteristicPoints?: number;
    attackDamage?: number;
    attackRange?: number;
}

export interface Characteristics {
    str: number;
    int: number;
    agi: number;
    cha: number;
    wis: number;
    fixedDamage: number;
}

export interface EntityConfig {
    name?: string;
    isAI?: boolean;
    level?: number;
    vit?: number;
    pa?: number;
    pm?: number;
    hp?: number;
    maxHp?: number;
    str?: number;
    int?: number;
    agi?: number;
    cha?: number;
    wis?: number;
}

export interface GridPosition {
    x: number;
    y: number;
}

// ==================== HECHIZOS ====================

export type SpellElement = 'fire' | 'water' | 'earth' | 'air' | 'neutral';

export type AreaPattern = 'single' | 'cross' | 'circle' | 'line' | 'cone' | 'ring' | 'star' | 'diagonal';

export interface SpellConfig {
    id: string;
    name: string;
    icon: string;
    description: string;
    element: SpellElement;
    paCost: number;
    minRange: number;
    maxRange: number;
    areaPattern: AreaPattern;
    areaSize: number;
    baseDamage: number;
    baseHeal?: number;
    scaling: SpellScaling;
    effects?: SpellEffect[];
    cooldown?: number;
    maxCastsPerTurn?: number;
    requiresLineOfSight?: boolean;
    color?: number;
    levelRequired?: number;
    class?: string;
    unlockLevel?: number;
}

export interface SpellScaling {
    stat: keyof Characteristics;
    ratio: number;
}

export interface SpellEffect {
    type: string;
    value: number;
    duration?: number;
    chance?: number;
}

// ==================== ITEMS / INVENTARIO ====================

export type ItemType = 'weapon' | 'hat' | 'cloak' | 'ring' | 'boots' | 'amulet' | 'belt' | 'shield' | 'consumable' | 'resource';

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface ItemConfig {
    id: string;
    name: string;
    icon: string;
    type: ItemType;
    rarity: ItemRarity;
    level: number;
    description?: string;
    stats?: Partial<Characteristics & { hp: number; pa: number; pm: number }>;
    effects?: ItemEffect[];
    value?: number;
    stackable?: boolean;
}

export interface ItemEffect {
    type: string;
    value: number;
}

export interface InventoryItem {
    item: ItemConfig;
    quantity: number;
    equipped?: boolean;
}

// ==================== ENEMIGOS ====================

export interface EnemyConfig {
    name: string;
    type: string;
    level: number;
    hp: number;
    maxHp: number;
    pa: number;
    pm: number;
    str: number;
    int: number;
    agi: number;
    cha: number;
    wis: number;
    attackDamage: number;
    attackRange: number;
    xpReward: number;
    kamasReward: number;
    color?: number;
    spells?: string[];
    dropTable?: DropEntry[];
}

export interface DropEntry {
    itemId: string;
    chance: number;
    minQuantity?: number;
    maxQuantity?: number;
}

export interface EnemyGroupConfig {
    name: string;
    minSize: number;
    maxSize: number;
    composition: EnemyConfig[];
    averageLevel: number;
}

// ==================== COMBATE ====================

export type CombatResult = 'victory' | 'defeat';

export interface CombatRewards {
    xp: number;
    kamas: number;
    drops: ItemConfig[];
    enemiesDefeated: number;
}

export interface TurnOrderEntry {
    entity?: any; // BaseEntity or subclass (legacy shape)
    initiative?: number;
    name?: string;
    isAI?: boolean;
    stats?: EntityStats;
    resetTurnPoints?: () => void;
}

// ==================== SUMMON ====================

export interface SummonConfig {
    name?: string;
    hp: number;
    damage: number;
    pm: number;
    owner: any; // Reference to owner entity
    duration: number;
}

// ==================== ZONA / MAPA ====================

export interface ZoneConfig {
    name: string;
    background: BackgroundConfig;
    tileColor?: number;
    tileAccent?: number;
    obstacles?: ObstacleConfig;
}

export interface BackgroundConfig {
    top: number;
    bottom: number;
}

export interface ObstacleConfig {
    count: number;
    types: string[];
}

export interface PortalDirection {
    direction: 'north' | 'south' | 'east' | 'west';
    targetX: number;
    targetY: number;
}

// ==================== NPC / DIALOGOS ====================

export interface DialogueResponse {
    text: string;
    next?: string | null;
    action?: () => void;
    condition?: () => boolean;
}

export interface DialogueNode {
    text: string;
    speaker?: string;
    responses?: DialogueResponse[];
    next?: string | null;
    temporary?: boolean;
    onEnter?: (scene?: any) => void;
    onExit?: (scene?: any) => void;
}

export type DialogueTree = Record<string, DialogueNode>;

export interface QuestConfig {
    id?: string;
    name?: string;
    description: string;
    started?: boolean;
    completed?: boolean;
    inProgressText?: string;
}

export interface NPCConfig {
    id?: string;
    name?: string;
    type?: 'villager' | 'merchant' | 'quest' | 'info';
    color?: number;
    icon?: string;
    dialogues?: string[];
    dialogueTree?: DialogueTree | null;
    startDialogueId?: string;
    shopItems?: string[];
    quest?: QuestConfig | null;
}

export interface MerchantConfig {
    name: string;
    shopItems: string[];
    buyMultiplier?: number;
    sellMultiplier?: number;
}

// ==================== FIREBASE / PERSONAJES ====================

export interface CharacterData {
    id?: string;
    userId: string;
    name: string;
    class: 'Warrior' | 'Mage' | 'Archer';
    race?: ClassName;
    level: number;
    xp: number;
    stats: EntityStats;
    spellIds: string[];
    spellPoints?: number;
    spellLevels?: Record<string, number>;
    inventory?: InventoryItem[];
    equipment?: Record<string, string>;
    kamas: number;
    createdAt?: any;
    lastPlayed?: any;
}

export type ClassName = CharacterData['class'];

export interface UserData {
    uid: string;
    email: string;
    displayName?: string;
    characters: CharacterData[];
}

// ==================== CONFIGURACIÓN ====================

export interface GameSettings {
    musicVolume: number;
    sfxVolume: number;
    masterVolume: number;
}

export interface KeyBindings {
    SPELL_1: string;
    SPELL_2: string;
    SPELL_3: string;
    SPELL_4: string;
    PAUSE: string;
    INVENTORY?: string;
    MAP?: string;
}

// ==================== EVENTOS ====================

export interface CombatEndEvent {
    result: CombatResult;
}

export interface SpellSelectedEvent {
    index: number;
    spell: SpellConfig;
}

export interface EnemyGroupClickedEvent {
    target: any;
    x: number;
    y: number;
}
