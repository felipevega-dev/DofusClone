# Guía Completa de Migración a TypeScript

> **Estado actual**: 18 de 68 archivos ya están en TypeScript.  
> **Objetivo**: Migrar los 50 archivos `.js` restantes a `.ts` con tipado correcto.  
> **Fecha**: Febrero 2026

---

## Tabla de Contenidos

1. [Resumen del Proyecto](#1-resumen-del-proyecto)
2. [Archivos Ya Migrados (.ts)](#2-archivos-ya-migrados-ts)
3. [Tipos Nuevos a Añadir (types/index.ts)](#3-tipos-nuevos-a-añadir-typesindexts)
4. [Plan de Migración por Fases](#4-plan-de-migración-por-fases)
5. [Guía Detallada por Archivo](#5-guía-detallada-por-archivo)
6. [Riesgos y Consideraciones](#6-riesgos-y-consideraciones)
7. [Checklist Final](#7-checklist-final)

---

## 1. Resumen del Proyecto

| Propiedad | Valor |
|---|---|
| **Framework** | Phaser 3 v3.90.0 |
| **Build Tool** | Vite 7.3.1 |
| **Firebase** | v12.9.0 (Auth + Firestore) |
| **Plugin UI** | phaser3-rex-plugins v1.80.18 |
| **TypeScript** | 5.9.3 |
| **Target** | ES2020 / ESNext modules |
| **tsconfig** | `strict: false`, `allowJs: true`, `checkJs: false` |

### Cómo funciona la migración gradual

El plugin `jsToTsResolve` en `vite.config.ts` intercepta imports que terminan en `.js` y, si el archivo `.js` no existe, intenta resolver `.ts`. Esto permite:

1. Renombrar `Foo.js` → `Foo.ts` sin cambiar ningún import existente
2. Todos los `import { X } from './Foo.js'` siguen funcionando
3. Migrar archivo por archivo sin romper nada

### Path Aliases

```
@core/*     → src/core/*
@entities/* → src/entities/*
@components/* → src/components/*
@managers/* → src/managers/*
@systems/*  → src/systems/*
@services/* → src/services/*
@scenes/*   → src/scenes/*
@ui/*       → src/ui/*
@utils/*    → src/utils/*
@config/*   → src/config/*
@data/*     → src/data/*
@styles/*   → src/styles/*
```

---

## 2. Archivos Ya Migrados (.ts)

| Archivo | Exports principales |
|---|---|
| `types/index.ts` | Todos los tipos/interfaces compartidos |
| `core/GameState.ts` | `GameState`, `gameData` (singleton), `GameStateManager` |
| `core/SpellConstants.ts` | `Elements`, `AreaPatterns` |
| `config/firebase-config.ts` | `firebaseConfig`, `FirebaseConfig` interface |
| `config/GameConfig.ts` | `GameConfig`, `GameConfigType`, `ClassConfig`, `getConfig()`, `setConfig()` |
| `styles/theme.ts` | `Theme`, `TextStyle`, `TextType`, `syncThemeToCSSVars()` |
| `utils/MathUtils.ts` | Funciones puras: `clamp`, `lerp`, `randomInt`, `manhattanDistance`, etc. |
| `utils/Pathfinding.ts` | `Pathfinding` class, `ReachableCell` interface |
| `core/ItemDatabase.ts` | `ITEM_DATABASE`, `ItemDefinition` |
| `data/EnemyData.ts` | `ENEMY_DATA`, `getEnemyConfig()` |
| `core/EventBus.ts` | `EventBus`, `GameEvents`, `GameEventName` |
| `systems/BuffSystem.ts` | `EffectType`, `ActiveEffect`, `BuffManager` |
| `managers/InventoryManager.ts` | `InventoryManager`, `inventoryManager` |
| `data/ClassSpells.ts` | Hechizos por clase, helpers de desbloqueo |
| `core/Spell.ts` | `Spell`, `SpellManager`, `createSpellFromId()` |
| `core/IsometricMap.ts` | `IsometricMap` |
| `core/WorldMap.ts` | `WorldMap` |
| `core/CombatArena.ts` | `CombatArena` |

---

## 3. Tipos Nuevos a Añadir (types/index.ts)

Antes de comenzar la migración, añadir estos tipos al archivo central `src/types/index.ts`:

```typescript
// ==================== CLASES DE PERSONAJE ====================

/** Nombre de clase de personaje */
export type ClassName = 'Warrior' | 'Mage' | 'Archer' | 'Healer' | 'Summoner';

// ==================== NPC / DIÁLOGOS ====================

export interface NPCConfig {
    name: string;
    type: 'merchant' | 'quest' | 'info';
    x: number;
    y: number;
    color: number;
    dialogueTree?: DialogueTree;
    dialogues?: string[];
    shopItems?: string[];
    quests?: string[];
}

export interface DialogueNode {
    text: string;
    speaker?: string;
    responses?: DialogueResponse[];
    next?: string | null;
    onEnter?: () => void;
    onExit?: () => void;
}

export interface DialogueResponse {
    text: string;
    next?: string | null;
    action?: () => void;
    condition?: () => boolean;
}

export type DialogueTree = Record<string, DialogueNode>;

// ==================== ENEMIGOS (datos base) ====================

/** ID de tipo de enemigo */
export type EnemyTypeId = 'goblin' | 'kobold' | 'skeleton' | 'wolf' | 'orc' | 'slime';

export interface EnemyBaseData {
    name: string;
    baseHP: number;
    basePA: number;
    basePM: number;
    baseStr: number;
    baseInt: number;
    baseAgi: number;
    baseCha: number;
    baseWis: number;
    baseAttack: number;
    attackRange: number;
    xpBase: number;
    kamasBase: number;
    color: number;
    model: 'humanoid' | 'skeleton' | 'beast' | 'slime';
    spells?: string[];
    dropTable?: DropEntry[];
    variations?: Record<string, EnemyVariation>;
}

export interface EnemyVariation {
    name?: string;
    level?: number;
    hpMult?: number;
    attackMult?: number;
    color?: number;
    extraDrops?: DropEntry[];
}

// ==================== BUFFS / EFECTOS ====================

export type EffectTypeName =
    | 'DAMAGE_OVER_TIME'
    | 'HEAL_OVER_TIME'
    | 'STAT_BUFF'
    | 'STAT_DEBUFF'
    | 'SHIELD'
    | 'STUN'
    | 'ROOT'
    | 'POISON'
    | 'LIFESTEAL'
    | 'REFLECT';

export interface ActiveEffectConfig {
    type: EffectTypeName;
    value: number;
    duration: number;
    stat?: string;
    source?: string;
    element?: SpellElement;
}

// ==================== TIENDA ====================

export interface MerchantConfig {
    name: string;
    shopItems: string[];
    buyMultiplier?: number;
    sellMultiplier?: number;
}

// ==================== MISIONES ====================

export interface Mission {
    id: string;
    title: string;
    description: string;
    status: 'active' | 'completed' | 'failed';
    objectives?: MissionObjective[];
    rewards?: MissionRewards;
    step?: number;
}

export interface MissionObjective {
    text: string;
    current: number;
    target: number;
}

export interface MissionRewards {
    xp?: number;
    kamas?: number;
    items?: string[];
}

// ==================== UI ====================

export interface ButtonOptions {
    width?: number;
    height?: number;
    color?: string;
    hoverColor?: string;
    textColor?: string;
    fontSize?: string;
    fontFamily?: string;
    style?: 'primary' | 'secondary' | 'danger';
    callback?: () => void;
}

export interface PanelOptions {
    backgroundColor?: number;
    backgroundAlpha?: number;
    borderColor?: number;
    borderWidth?: number;
    borderRadius?: number;
    padding?: number;
    title?: string | null;
    titleColor?: string;
    titleSize?: string;
}

export interface ModalOptions {
    title?: string;
    message?: string;
    width?: number;
    height?: number;
    buttons?: ModalButtonConfig[];
    closeOnBackdrop?: boolean;
    closeOnEsc?: boolean;
}

export interface ModalButtonConfig {
    text: string;
    style?: 'primary' | 'secondary' | 'danger';
    onClick?: () => void;
}

export interface CharacterCardOptions {
    height?: number;
    selected?: boolean;
    showDeleteButton?: boolean;
}

export interface MenuOption {
    text: string;
    action: () => void;
    color?: string;
}

// ==================== PANELES DE RESULTADO ====================

export interface VictoryData {
    xp: number;
    kamas: number;
    drops: ItemConfig[];
    duration: number;
    rounds: number;
    enemies: any[];    // Enemy[] tras migración
    player: any;       // Player tras migración
    worldScene: any;   // WorldScene tras migración
}

export interface DefeatData {
    duration: number;
    rounds: number;
    enemies: any[];
    worldScene: any;
}

// ==================== TIMELINE ====================

export interface TimelineEntity {
    name: string;
    isAI: boolean;
    stats: {
        hp: number;
        maxHp: number;
    };
}

// ==================== WORLD SCENE INTERFACE ====================

/**
 * Interfaz pública de WorldScene para uso por componentes.
 * Los componentes deben referenciar este tipo en vez de WorldScene directamente
 * para evitar dependencias circulares.
 */
export interface IWorldScene extends Phaser.Scene {
    map: any;           // IsometricMap tras migración
    player: any;        // Player tras migración
    enemies: any[];     // EnemyGroup[] tras migración
    npcs: any[];        // NPC[] tras migración
    turnManager: any;   // TurnManager tras migración
    pathfinding: any;   // Pathfinding tras migración
    combatController: any;
    combatArena: any;
    summons: any[];
    spellManager: any;
    audioManager: any;
    inventory: any;
    selectSpell(index: number): void;
    finishCombat(result: string): void;
}

// ==================== EVENTO BUS ====================

export type EventCallback = (...args: any[]) => void;
```

> **Nota**: Los campos `any` se irán refinando conforme se migren las clases correspondientes.

---

## 4. Plan de Migración por Fases

### Fase 1 — Datos puros (sin dependencias Phaser)
> **0 dependencias de Phaser, solo lógica y datos**

| # | Archivo | Líneas | Exports | Depende de |
|---|---|---|---|---|
| 1 | `core/ItemDatabase.js` | 314 | `ITEM_DATABASE` | — |
| 2 | `data/EnemyData.js` | 218 | `ENEMY_DATA`, `getEnemyConfig()` | — |
| 3 | `core/EventBus.js` | 222 | `EventBus` (singleton), `GameEvents` | — |
| 4 | `systems/BuffSystem.js` | 259 | `EffectType`, `ActiveEffect`, `BuffManager` | EventBus |
| 5 | `managers/InventoryManager.js` | 353 | `InventoryManager`, `inventoryManager` | ItemDatabase, EventBus |

### Fase 2 — Core con Phaser ligero
> **Lógica central del juego**

| # | Archivo | Líneas | Exports | Depende de |
|---|---|---|---|---|
| 6 | `data/ClassSpells.js` | 468 | Spell arrays, `getSpellsForClass()`, etc. | Spell, SpellConstants.ts |
| 7 | `core/Spell.js` | 631 | `Spell`, `SpellManager`, `createSpellFromId()` | SpellConstants.ts, ClassSpells |
| 8 | `core/IsometricMap.js` | 480 | `IsometricMap` | — |
| 9 | `core/WorldMap.js` | 438 | `WorldMap` | — |
| 10 | `core/CombatArena.js` | 215 | `CombatArena` | IsometricMap |

### Fase 3 — Entidades
> **Jerarquía de herencia: BaseEntity → Enemy/Player/Summon**

| # | Archivo | Líneas | Exports | Depende de |
|---|---|---|---|---|
| 11 | `entities/BaseEntity.js` | 324 | `BaseEntity` | — |
| 12 | `entities/Enemy.js` | 329 | `Enemy` | BaseEntity |
| 13 | `entities/Player.js` | 366 | `Player` | BaseEntity, GameState.ts, ClassSpells |
| 14 | `entities/Summon.js` | 253 | `Summon` | BaseEntity |
| 15 | `entities/NPC.js` | 296 | `NPC` | — |
| 16 | `entities/EnemyGroup.js` | 420 | `EnemyGroup` | Enemy, EnemyData |

### Fase 4 — Sistemas y Servicios
> **Lógica de juego + Firebase**

| # | Archivo | Líneas | Exports | Depende de |
|---|---|---|---|---|
| 17 | `systems/LevelSystem.js` | 295 | `LevelSystem`, `calculateCombatRewards()` | ItemDatabase |
| 18 | `systems/DialogueSystem.js` | 165 | `DialogueSystem` | — |
| 19 | `systems/ShopSystem.js` | 175 | `ShopSystem` | ItemDatabase |
| 20 | `services/FirebaseService.js` | 487 | `FirebaseService`, `firebaseService` | firebase-config.ts |
| 21 | `services/DataManager.js` | 475 | `DataManager` | FirebaseService, EventBus |
| 22 | `managers/TurnManager.js` | 330 | `TurnManager` | GameState.ts |
| 23 | `managers/AudioManager.js` | 423 | `AudioManager` | GameState.ts |

### Fase 5 — UI Components (de abajo hacia arriba)
> **Componentes reutilizables de interfaz**

| # | Archivo | Líneas | Exports | Depende de |
|---|---|---|---|---|
| 24 | `ui/components/UIBase.js` | 165 | `UIBase` | theme.ts |
| 25 | `ui/components/Panel.js` | 122 | `Panel` | theme.ts |
| 26 | `ui/components/Button.js` | 93 | `Button` | theme.ts |
| 27 | `ui/components/CharacterCard.js` | 168 | `CharacterCard` | theme.ts |
| 28 | `ui/components/Modal.js` | 172 | `Modal` | theme.ts, Panel, Button |
| 29 | `ui/Timeline.js` | 268 | `Timeline` | — |
| 30 | `ui/ContextMenu.js` | 201 | `ContextMenu` | theme.ts |
| 31 | `ui/Inventory.js` | 519 | `Inventory` | ItemDatabase, theme.ts, UIBase |
| 32 | `ui/StatsPanel.js` | 297 | `StatsPanel` | theme.ts, UIBase |
| 33 | `ui/SpellBook.js` | 495 | `SpellBook` | ClassSpells, theme.ts |
| 34 | `ui/MissionPanel.js` | 200 | `MissionPanel` | theme.ts, UIBase |
| 35 | `ui/VictoryPanel.js` | 324 | `VictoryPanel` (Scene) | theme.ts |
| 36 | `ui/DefeatPanel.js` | 160 | `DefeatPanel` (Scene) | theme.ts |

### Fase 6 — Components (WorldScene plugins)
> **Componentes modulares de WorldScene**

| # | Archivo | Líneas | Exports | Depende de |
|---|---|---|---|---|
| 37 | `components/BackgroundManager.js` | 155 | `BackgroundManager` | — |
| 38 | `components/CameraController.js` | 110 | `CameraController` | — |
| 39 | `components/CombatController.js` | 215 | `CombatController` | CombatArena, Pathfinding.ts, GameState.ts |
| 40 | `components/CombatResultsManager.js` | 105 | `CombatResultsManager` | LevelSystem |
| 41 | `components/EntityManager.js` | 269 | `EntityManager` | Player, NPC, Summon, EnemyGroup, etc. |
| 42 | `components/InputController.js` | 356 | `InputController` | GameState.ts |
| 43 | `components/PortalSystem.js` | 219 | `PortalSystem` | GameState.ts, Pathfinding.ts |

### Fase 7 — Escenas (de simple a compleja)
> **Migrar al final porque dependen de todo lo anterior**

| # | Archivo | Líneas | Exports | Depende de |
|---|---|---|---|---|
| 44 | `scenes/LoginScene.js` | 200 | `LoginScene` | FirebaseService |
| 45 | `scenes/ServerSelectionScene.js` | 68 | `ServerSelectionScene` | FirebaseService |
| 46 | `scenes/CharacterCreationScene.js` | 175 | `CharacterCreationScene` | FirebaseService, ClassSpells |
| 47 | `scenes/CharacterSelectionScene.js` | 379 | `CharacterSelectionScene` | FirebaseService, GameState, UI components |
| 48 | `scenes/MainMenu.js` | 391 | `MainMenu` | theme.ts |
| 49 | `scenes/PauseScene.js` | 200 | `PauseScene` | FirebaseService, theme.ts |
| 50 | `scenes/OptionsScene.js` | 411 | `OptionsScene`, `KeyBindButton` | GameState.ts |
| 51 | `scenes/GameHUD.js` | 280 | `GameHUD` | UI panels, theme.ts, GameState.ts |
| 52 | `scenes/CombatUI.js` | 674 | `CombatUI` | GameState.ts, Spell |
| 53 | `scenes/WorldScene.js` | 713 | `WorldScene` | **TODO** (20+ imports) |

### Fase 8 — Entry Point y Barrels
> **Últimos en migrar**

| # | Archivo | Líneas | Exports | Depende de |
|---|---|---|---|---|
| 54 | `utils/index.js` | 6 | Re-exports | MathUtils.ts, Pathfinding.ts |
| 55 | `core/index.js` | 11 | Re-exports | Todos los core |
| 56 | `entities/index.js` | 8 | Re-exports | Todas las entidades |
| 57 | `components/index.js` | 9 | Re-exports | Todos los components |
| 58 | `managers/index.js` | 5 | Re-exports | Todos los managers |
| 59 | `systems/index.js` | 8 | Re-exports | Todos los systems |
| 60 | `main.js` | 60 | `GameState`, `gameData` | Todas las scenes |

### Fase 9 — Verificación final y limpieza
> **Validación técnica y funcional**

- Ejecutar `npx tsc --noEmit` y `npx vite build` sin errores
- Smoke test: login/registro, crear personaje, seleccionar personaje, entrar al mundo
- Verificar UI: abrir inventario, stats, spellbook, misiones
- Iniciar combate, lanzar hechizos, terminar turno, finalizar combate
- Revisar consola por warnings/errores y corregirlos
- Confirmar ausencia de `.js` duplicados y de imports rotos

---

## 5. Guía Detallada por Archivo

### Convención para cada archivo

```
1. Renombrar:  Foo.js → Foo.ts
2. Añadir imports de tipos:  import type { ... } from '../types/index.js';
3. Tipar clase/funciones:  constructor, métodos, propiedades
4. Verificar:  npx tsc --noEmit
5. Build:  npx vite build
```

---

### FASE 1 — Datos puros

#### 1. `core/ItemDatabase.js` → `core/ItemDatabase.ts`

```typescript
// Cambiar de:
export const ITEM_DATABASE = { ... };

// A:
import type { ItemConfig } from '../types/index.js';
export const ITEM_DATABASE: Record<string, ItemConfig> = { ... };
```

**Conversión**: Solo añadir tipo al objeto. Sin lógica.

---

#### 2. `data/EnemyData.js` → `data/EnemyData.ts`

```typescript
import type { EnemyConfig, EnemyBaseData, EnemyTypeId } from '../types/index.js';

export const ENEMY_DATA: Record<string, EnemyBaseData> = { ... };

export function getEnemyConfig(typeId: string, variationId?: string): EnemyConfig {
    // ... mismo cuerpo
}
```

**Conversión**: Tipar `ENEMY_DATA`, tipar la función `getEnemyConfig`.

---

#### 3. `core/EventBus.js` → `core/EventBus.ts`

```typescript
import type { EventCallback } from '../types/index.js';

interface EventListeners {
    [event: string]: EventCallback[];
}

class EventBusClass {
    private listeners: EventListeners = {};

    on(event: string, callback: EventCallback): void { ... }
    off(event: string, callback: EventCallback): void { ... }
    emit(event: string, ...args: any[]): void { ... }
    once(event: string, callback: EventCallback): void { ... }
    clear(): void { ... }
}

export const EventBus = new EventBusClass();

/** Nombres de eventos tipados */
export const GameEvents = {
    // Combate
    COMBAT_START: 'combat:start',
    COMBAT_END: 'combat:end',
    TURN_START: 'turn:start',
    TURN_END: 'turn:end',
    // ... ~40 event strings
} as const;

export type GameEventName = typeof GameEvents[keyof typeof GameEvents];
```

**Conversión**: Tipar clase + exportar `GameEventName` como union type.

---

#### 4. `systems/BuffSystem.js` → `systems/BuffSystem.ts`

```typescript
import type { EffectTypeName, ActiveEffectConfig } from '../types/index.js';
import { EventBus, GameEvents } from '../core/EventBus.js';

export const EffectType: Record<string, EffectTypeName> = {
    DAMAGE_OVER_TIME: 'DAMAGE_OVER_TIME',
    // ...
} as const;

export class ActiveEffect {
    type: EffectTypeName;
    value: number;
    duration: number;
    remainingDuration: number;
    stat?: string;
    source?: string;
    element?: string;

    constructor(config: ActiveEffectConfig) { ... }
    tick(): { type: EffectTypeName; value: number } { ... }
    isExpired(): boolean { ... }
}

export class BuffManager {
    private effects: Map<any, ActiveEffect[]> = new Map();

    addEffect(entity: any, config: ActiveEffectConfig): ActiveEffect { ... }
    removeEffect(entity: any, effect: ActiveEffect): void { ... }
    processEffects(entity: any): void { ... }
    getEffects(entity: any): ActiveEffect[] { ... }
    clearAll(): void { ... }
}
```

---

#### 5. `managers/InventoryManager.js` → `managers/InventoryManager.ts`

```typescript
import type { ItemConfig, InventoryItem } from '../types/index.js';
import { ITEM_DATABASE } from '../core/ItemDatabase.js';
import { EventBus, GameEvents } from '../core/EventBus.js';

export class InventoryManager {
    private items: InventoryItem[] = [];
    private maxSlots: number = 40;
    private equipment: Record<string, ItemConfig | null> = {};

    addItem(itemId: string, quantity?: number): boolean { ... }
    removeItem(itemId: string, quantity?: number): boolean { ... }
    getItems(): InventoryItem[] { ... }
    equipItem(itemId: string, slot: string): boolean { ... }
    unequipItem(slot: string): ItemConfig | null { ... }
    getEquipment(): Record<string, ItemConfig | null> { ... }
    getEquipmentBonuses(): Partial<Characteristics> { ... }
}

export const inventoryManager = new InventoryManager();
```

---

### FASE 2 — Core con Phaser

#### 6. `data/ClassSpells.js` → `data/ClassSpells.ts`

```typescript
import type { SpellConfig, ClassName } from '../types/index.js';
import { Spell, Elements, AreaPatterns } from '../core/Spell.js';

export const SpellUnlockLevels: Record<string, number> = { ... };

export const WarriorSpells: Spell[] = [ ... ];
export const MageSpells: Spell[] = [ ... ];
export const ArcherSpells: Spell[] = [ ... ];

export function getSpellsForClass(className: ClassName): Spell[] { ... }
export function getInitialSpellIds(className: ClassName): string[] { ... }
export function getSpellById(spellId: string): Spell | undefined { ... }
export function getNewSpellsAtLevel(className: ClassName, level: number): Spell[] { ... }
export function getXpForLevel(level: number): number { ... }
export function getLevelFromXp(xp: number): number { ... }
```

> **⚠️ Dependencia circular**: `Spell.js` ↔ `ClassSpells.js`. `Spell` importa `getSpellById` de ClassSpells, y ClassSpells importa `Spell` class. Migrar ambos juntos.

---

#### 7. `core/Spell.js` → `core/Spell.ts`

```typescript
import Phaser from 'phaser';
import type { SpellConfig, SpellEffect, SpellElement, AreaPattern, GridPosition, Characteristics } from '../types/index.js';
import { Elements, AreaPatterns } from './SpellConstants.js';

export { Elements, AreaPatterns };

export class Spell {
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
    scaling: { stat: keyof Characteristics; ratio: number };
    effects: SpellEffect[];
    cooldown: number;
    maxCastsPerTurn: number;
    requiresLineOfSight: boolean;
    color: number;
    levelRequired: number;
    // runtime
    currentCooldown: number;
    castsThisTurn: number;

    constructor(config: SpellConfig) { ... }

    canCast(casterPA: number): boolean { ... }
    isInRange(distance: number): boolean { ... }
    getAffectedCells(targetX: number, targetY: number, casterX: number, casterY: number): GridPosition[] { ... }
    calculateDamage(casterStats: Characteristics): number { ... }
    resetTurnCounters(): void { ... }
    startCooldown(): void { ... }
    reduceCooldowns(): void { ... }
}

interface DamageResult {
    damage: number;
    isCritical: boolean;
    element: SpellElement;
}

export class SpellManager {
    private scene: Phaser.Scene;

    constructor(scene: Phaser.Scene) { ... }

    castSpell(spell: Spell, caster: any, targetX: number, targetY: number, targets: any[]): void { ... }
    applyDamage(spell: Spell, caster: any, target: any): DamageResult { ... }
    applyEffects(spell: Spell, caster: any, target: any): void { ... }
    showDamageNumber(x: number, y: number, damage: number, isCritical: boolean, element: SpellElement): void { ... }
    playSpellAnimation(spell: Spell, fromX: number, fromY: number, toX: number, toY: number): void { ... }
}

export function createSpellFromId(spellId: string): Spell | null { ... }
```

---

#### 8. `core/IsometricMap.js` → `core/IsometricMap.ts`

```typescript
import type { GridPosition, ZoneConfig } from '../types/index.js';

interface TileData {
    walkable: boolean;
    occupied: boolean;
    entity: any | null;
    decoration: any | null;
}

export class IsometricMap {
    private scene: Phaser.Scene;
    private container: Phaser.GameObjects.Container;
    private tiles: TileData[][];
    width: number;
    height: number;
    tileWidth: number;
    tileHeight: number;
    zoneConfig: ZoneConfig;

    constructor(scene: Phaser.Scene, width: number, height: number, config?: Partial<ZoneConfig>) { ... }

    gridToScreen(gridX: number, gridY: number): { x: number; y: number } { ... }
    screenToGrid(screenX: number, screenY: number): GridPosition { ... }
    isInBounds(x: number, y: number): boolean { ... }
    isWalkable(x: number, y: number): boolean { ... }
    setWalkable(x: number, y: number, walkable: boolean): void { ... }
    setOccupied(x: number, y: number, entity: any | null): void { ... }
    getEntityAt(x: number, y: number): any | null { ... }
    highlightTile(x: number, y: number, color: number, alpha?: number): void { ... }
    clearHighlights(): void { ... }
    getContainer(): Phaser.GameObjects.Container { ... }
    destroy(): void { ... }
}
```

---

#### 9. `core/WorldMap.js` → `core/WorldMap.ts`

```typescript
import type { ZoneConfig } from '../types/index.js';

interface WorldZone extends ZoneConfig {
    gridX: number;
    gridY: number;
}

export class WorldMap {
    private scene: Phaser.Scene;
    private container: Phaser.GameObjects.Container;
    private zones: WorldZone[][];
    currentZoneX: number;
    currentZoneY: number;

    constructor(scene: Phaser.Scene) { ... }

    getCurrentZone(): ZoneConfig { ... }
    getZoneAt(x: number, y: number): ZoneConfig | null { ... }
    changeZone(direction: 'north' | 'south' | 'east' | 'west'): ZoneConfig | null { ... }
    showMinimap(): void { ... }
    hideMinimap(): void { ... }
}
```

---

#### 10. `core/CombatArena.js` → `core/CombatArena.ts`

```typescript
import type { GridPosition } from '../types/index.js';
import { IsometricMap } from './IsometricMap.js';

export class CombatArena {
    private baseMap: IsometricMap;
    private arenaMap: IsometricMap;
    private scene: Phaser.Scene;
    playerSpawns: GridPosition[];
    enemySpawns: GridPosition[];

    constructor(scene: Phaser.Scene, baseMap: IsometricMap) { ... }

    generate(width: number, height: number): IsometricMap { ... }
    getPlayerSpawns(): GridPosition[] { ... }
    getEnemySpawns(): GridPosition[] { ... }
    placeEntity(entity: any, position: GridPosition): void { ... }
    destroy(): void { ... }
}
```

---

### FASE 3 — Entidades

#### 11. `entities/BaseEntity.js` → `entities/BaseEntity.ts`

```typescript
import type { EntityConfig, EntityStats, Characteristics, GridPosition } from '../types/index.js';

export class BaseEntity {
    scene: Phaser.Scene;
    map: any;  // IsometricMap
    name: string;
    isAI: boolean;
    gridX: number;
    gridY: number;
    stats: EntityStats;
    sprite: Phaser.GameObjects.Graphics | null;
    healthBar: {
        bg: Phaser.GameObjects.Graphics;
        fill: Phaser.GameObjects.Graphics;
    } | null;
    isDead: boolean;
    buffs: any[];  // ActiveEffect[]

    constructor(scene: Phaser.Scene, map: any, gridX: number, gridY: number, config?: EntityConfig) { ... }

    createSprite(): void { ... }
    createHealthBar(): void { ... }
    updateHealthBar(): void { ... }
    updatePosition(): void { ... }
    moveTo(path: GridPosition[]): Promise<void> { ... }
    takeDamage(damage: number, element?: string): number { ... }
    heal(amount: number): number { ... }
    resetTurnResources(): void { ... }
    usePA(amount: number): boolean { ... }
    usePM(amount: number): boolean { ... }
    isAlive(): boolean { ... }
    destroy(): void { ... }
}
```

---

#### 12. `entities/Enemy.js` → `entities/Enemy.ts`

```typescript
import type { EnemyConfig, GridPosition } from '../types/index.js';
import { BaseEntity } from './BaseEntity.js';

export class Enemy extends BaseEntity {
    attackDamage: number;
    attackRange: number;
    xpReward: number;
    kamasReward: number;
    dropTable: any[];
    color: number;
    model: string;

    constructor(scene: Phaser.Scene, map: any, gridX: number, gridY: number, config: EnemyConfig) { ... }

    createVisualModel(): void { ... }
    executeAITurn(player: BaseEntity, pathfinding: any): Promise<void> { ... }
    tryAttack(target: BaseEntity): boolean { ... }
}
```

---

#### 13. `entities/Player.js` → `entities/Player.ts`

```typescript
import type { CharacterData, ClassName } from '../types/index.js';
import { BaseEntity } from './BaseEntity.js';
import { GameState, gameData } from '../core/GameState.js';

export class Player extends BaseEntity {
    characterId: string;
    race: ClassName;
    xp: number;
    xpToNextLevel: number;
    spellIds: string[];
    kamas: number;
    bonusAttack: number;
    characteristicPoints: number;
    equippedItems: Record<string, string>;

    constructor(scene: Phaser.Scene, map: any, gridX: number, gridY: number, config?: any) { ... }

    loadFromCharacterData(charData: CharacterData): void { ... }
    loadFromFirebase(): Promise<void> { ... }
    getDataForSave(): Partial<CharacterData> { ... }
    addXp(amount: number): { leveledUp: boolean; newLevel?: number } { ... }
    addKamas(amount: number): void { ... }
    addCharacteristicPoint(stat: string, points?: number): boolean { ... }
}
```

---

#### 14. `entities/Summon.js` → `entities/Summon.ts`

```typescript
import type { SummonConfig } from '../types/index.js';
import { BaseEntity } from './BaseEntity.js';

export class Summon extends BaseEntity {
    isSummon: true;
    isAlly: boolean;
    owner: BaseEntity;
    turnsRemaining: number;
    baseDamage: number;

    constructor(scene: Phaser.Scene, map: any, gridX: number, gridY: number, config: SummonConfig) { ... }

    executeAITurn(enemies: BaseEntity[], pathfinding: any): Promise<void> { ... }
    onTurnStart(): void { ... }
    isExpired(): boolean { ... }
}
```

---

#### 15. `entities/NPC.js` → `entities/NPC.ts`

```typescript
import type { NPCConfig, DialogueTree } from '../types/index.js';

export class NPC {
    scene: Phaser.Scene;
    map: any;
    name: string;
    type: 'merchant' | 'quest' | 'info';
    gridX: number;
    gridY: number;
    color: number;
    dialogueTree: DialogueTree | null;
    dialogues: string[];
    shopItems: string[];
    container: Phaser.GameObjects.Container;
    sprite: Phaser.GameObjects.Graphics;

    constructor(scene: Phaser.Scene, map: any, config: NPCConfig) { ... }

    createSprite(): void { ... }
    interact(): void { ... }
    showIndicator(): void { ... }
    destroy(): void { ... }
}
```

---

#### 16. `entities/EnemyGroup.js` → `entities/EnemyGroup.ts`

```typescript
import type { EnemyConfig, EnemyGroupConfig, GridPosition } from '../types/index.js';
import { Enemy } from './Enemy.js';
import { getEnemyConfig } from '../data/EnemyData.js';

export class EnemyGroup {
    scene: Phaser.Scene;
    map: any;
    gridX: number;
    gridY: number;
    name: string;
    composition: EnemyConfig[];
    averageLevel: number;
    container: Phaser.GameObjects.Container;

    constructor(scene: Phaser.Scene, map: any, config: EnemyGroupConfig, gridX: number, gridY: number) { ... }

    createVisuals(): void { ... }
    spawnEnemiesForCombat(combatMap: any, spawnPositions: GridPosition[]): Enemy[] { ... }
    showTooltip(): void { ... }
    hideTooltip(): void { ... }
    moveRandom(): void { ... }
    destroy(): void { ... }
}
```

---

### FASE 4 — Sistemas y Servicios

#### 17. `systems/LevelSystem.js` → `systems/LevelSystem.ts`

```typescript
import type { CombatRewards, ItemConfig, DropEntry } from '../types/index.js';
import { ITEM_DATABASE } from '../core/ItemDatabase.js';

export class LevelSystem {
    private scene: Phaser.Scene;

    constructor(scene: Phaser.Scene) { ... }

    showLevelUpEffect(entity: any): void { ... }
    showXpGain(entity: any, xp: number): void { ... }
}

export function calculateCombatRewards(
    enemies: any[],
    playerLevel: number
): CombatRewards { ... }
```

---

#### 18. `systems/DialogueSystem.js` → `systems/DialogueSystem.ts`

```typescript
import type { DialogueTree, DialogueNode, DialogueResponse } from '../types/index.js';

export class DialogueSystem {
    private scene: Phaser.Scene;
    private container: Phaser.GameObjects.Container | null;
    private currentTree: DialogueTree | null;
    private currentNodeId: string | null;
    private isActive: boolean;

    constructor(scene: Phaser.Scene) { ... }

    startDialogue(tree: DialogueTree, startNode?: string): void { ... }
    showNode(nodeId: string): void { ... }
    selectResponse(response: DialogueResponse): void { ... }
    endDialogue(): void { ... }
}
```

---

#### 19. `systems/ShopSystem.js` → `systems/ShopSystem.ts`

```typescript
import type { ItemConfig, MerchantConfig } from '../types/index.js';
import { ITEM_DATABASE } from '../core/ItemDatabase.js';

export class ShopSystem {
    private scene: Phaser.Scene;
    private container: Phaser.GameObjects.Container | null;
    private isOpen: boolean;
    private currentMerchant: MerchantConfig | null;

    constructor(scene: Phaser.Scene) { ... }

    open(merchant: MerchantConfig): void { ... }
    close(): void { ... }
    buyItem(itemId: string): boolean { ... }
    sellItem(itemId: string): boolean { ... }
}
```

---

#### 20. `services/FirebaseService.js` → `services/FirebaseService.ts`

```typescript
import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
    getAuth,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signInAnonymously,
    signOut,
    onAuthStateChanged,
    type Auth,
    type User,
    type UserCredential
} from 'firebase/auth';
import {
    getFirestore,
    doc,
    getDoc,
    setDoc,
    updateDoc,
    deleteDoc,
    collection,
    query,
    where,
    getDocs,
    serverTimestamp,
    type Firestore,
    type DocumentReference,
    type DocumentData
} from 'firebase/firestore';
import { firebaseConfig } from '../config/firebase-config.js';
import type { CharacterData, UserData } from '../types/index.js';

export class FirebaseService {
    private app: FirebaseApp;
    private auth: Auth;
    private db: Firestore;
    private currentUser: User | null;
    private characterCache: Map<string, { data: CharacterData[]; timestamp: number }>;
    private cacheTTL: number;

    constructor() { ... }

    // Auth
    async login(email: string, password: string): Promise<UserCredential> { ... }
    async register(email: string, password: string): Promise<UserCredential> { ... }
    async loginAnonymously(): Promise<UserCredential> { ... }
    async logout(): Promise<void> { ... }
    async ensureAuthenticated(): Promise<User> { ... }
    isAuthenticated(): boolean { ... }
    getCurrentUser(): User | null { ... }
    onAuthChange(callback: (user: User | null) => void): void { ... }

    // Characters
    async getCharacters(): Promise<CharacterData[]> { ... }
    async createCharacter(data: Omit<CharacterData, 'id'>): Promise<{ success: boolean; id?: string }> { ... }
    async saveCharacter(charId: string, data: Partial<CharacterData>): Promise<{ success: boolean }> { ... }
    async deleteCharacter(charId: string): Promise<{ success: boolean }> { ... }
}

export const firebaseService = new FirebaseService();
```

---

#### 21. `services/DataManager.js` → `services/DataManager.ts`

```typescript
import type { ItemConfig, SpellConfig } from '../types/index.js';
import { firebaseService } from './FirebaseService.js';
import { EventBus, GameEvents } from '../core/EventBus.js';

export class DataManager {
    private items: Map<string, ItemConfig>;
    private spells: Map<string, SpellConfig>;
    private isLoaded: boolean;

    constructor() { ... }

    async loadStaticData(): Promise<void> { ... }
    getItem(id: string): ItemConfig | undefined { ... }
    getSpell(id: string): SpellConfig | undefined { ... }
    resolveItemReferences(itemIds: string[]): ItemConfig[] { ... }
    resolveSpellReferences(spellIds: string[]): SpellConfig[] { ... }
}

export default new DataManager();
```

---

#### 22. `managers/TurnManager.js` → `managers/TurnManager.ts`

```typescript
import type { TurnOrderEntry } from '../types/index.js';
import { GameState, gameData } from '../core/GameState.js';

type TurnState = 'idle' | 'active' | 'waiting' | 'animating';

export class TurnManager {
    private scene: Phaser.Scene;
    private turnOrder: TurnOrderEntry[];
    private currentIndex: number;
    private currentTurn: number;
    private state: TurnState;
    private turnTimer: Phaser.Time.TimerEvent | null;

    constructor(scene: Phaser.Scene) { ... }

    startCombat(participants: any[]): void { ... }
    calculateTurnOrder(participants: any[]): TurnOrderEntry[] { ... }
    nextTurn(): void { ... }
    endTurn(): void { ... }
    getCurrentEntity(): any { ... }
    isPlayerTurn(): boolean { ... }
    getTurnOrder(): TurnOrderEntry[] { ... }
    getCurrentTurnNumber(): number { ... }
    endCombat(): void { ... }
}
```

---

#### 23. `managers/AudioManager.js` → `managers/AudioManager.ts`

```typescript
import { gameData } from '../core/GameState.js';

interface SoundAsset {
    key: string;
    config?: Phaser.Types.Sound.SoundConfig;
}

export class AudioManager {
    private scene: Phaser.Scene;
    private currentMusic: Phaser.Sound.BaseSound | null;
    private sounds: Map<string, Phaser.Sound.BaseSound>;
    private audioContext: AudioContext | null;

    constructor(scene: Phaser.Scene) { ... }

    playMusic(key: string, config?: Phaser.Types.Sound.SoundConfig): void { ... }
    stopMusic(): void { ... }
    playSound(key: string): void { ... }
    playTone(frequency: number, duration: number, type?: OscillatorType): void { ... }
    updateVolumes(): void { ... }
    setMasterVolume(volume: number): void { ... }
    setMusicVolume(volume: number): void { ... }
    setSfxVolume(volume: number): void { ... }
    destroy(): void { ... }
}
```

---

### FASE 5 — UI Components

#### 24. `ui/components/UIBase.js` → `ui/components/UIBase.ts`

```typescript
import Phaser from 'phaser';
import { Theme } from '../../styles/theme.js';

export class UIBase {
    protected scene: Phaser.Scene;
    protected isVisible: boolean;
    protected container: Phaser.GameObjects.Container | null;
    protected width: number;
    protected height: number;
    protected panelColor: number;
    protected borderColor: number;
    protected borderWidth: number;
    protected borderRadius: number;

    constructor(scene: Phaser.Scene) { ... }

    init(x: number, y: number, width: number, height: number, title?: string): Phaser.GameObjects.Container { ... }
    protected createOverlay(): void { ... }
    protected createPanelBackground(): void { ... }
    protected createHeader(titleText: string): void { ... }
    protected createCloseButton(): void { ... }
    show(): void { ... }
    hide(): void { ... }
    toggle(): void { ... }
    updateDisplay(): void { ... }
    destroy(): void { ... }
}
```

---

#### 25. `ui/components/Panel.js` → `ui/components/Panel.ts`

```typescript
import type { PanelOptions } from '../../types/index.js';
import { Theme } from '../../styles/theme.js';

export class Panel {
    scene: Phaser.Scene;
    container: Phaser.GameObjects.Container;
    private background: Phaser.GameObjects.Graphics | Phaser.GameObjects.Rectangle;
    private contentContainer: Phaser.GameObjects.Container;
    private titleText: Phaser.GameObjects.Text | null;
    private options: Required<PanelOptions>;
    x: number;
    y: number;
    width: number;
    height: number;

    constructor(scene: Phaser.Scene, x: number, y: number, width: number, height: number, options?: PanelOptions) { ... }

    addContent(gameObject: Phaser.GameObjects.GameObject): void { ... }
    setTitle(text: string): void { ... }
    destroy(): void { ... }
}
```

---

#### 26. `ui/components/Button.js` → `ui/components/Button.ts`

```typescript
import Phaser from 'phaser';
import type { ButtonOptions } from '../../types/index.js';
import { Theme } from '../../styles/theme.js';

export class Button extends Phaser.GameObjects.Container {
    container: this;  // self-alias para compatibilidad
    private bg: Phaser.GameObjects.Graphics;
    private label: Phaser.GameObjects.Text;
    private options: Required<ButtonOptions>;

    constructor(
        scene: Phaser.Scene,
        x: number,
        y: number,
        text: string,
        callbackOrOptions?: (() => void) | ButtonOptions,
        options?: ButtonOptions
    ) { ... }

    private draw(isHover: boolean): void { ... }
    setText(text: string): void { ... }
    setEnabled(enabled: boolean): void { ... }
}
```

---

#### 27. `ui/components/CharacterCard.js` → `ui/components/CharacterCard.ts`

```typescript
import type { CharacterData, CharacterCardOptions } from '../../types/index.js';
import { Theme } from '../../styles/theme.js';

export class CharacterCard {
    scene: Phaser.Scene;
    container: Phaser.GameObjects.Container;
    private background: Phaser.GameObjects.Rectangle;
    private isSelected: boolean;
    private character: CharacterData;
    private onSelect: ((char: CharacterData) => void) | null;
    private onDelete: ((char: CharacterData) => void) | null;
    private options: Required<CharacterCardOptions>;

    constructor(
        scene: Phaser.Scene,
        x: number,
        y: number,
        width: number,
        character: CharacterData,
        onSelect?: (char: CharacterData) => void,
        onDelete?: (char: CharacterData) => void,
        options?: CharacterCardOptions
    ) { ... }

    private create(): Phaser.GameObjects.Container { ... }
    setSelected(selected: boolean): void { ... }
    destroy(): void { ... }
}
```

---

#### 28. `ui/components/Modal.js` → `ui/components/Modal.ts`

```typescript
import Phaser from 'phaser';
import type { ModalOptions, ModalButtonConfig } from '../../types/index.js';
import { Theme } from '../../styles/theme.js';
import { Panel } from './Panel.js';
import { Button } from './Button.js';

export class Modal {
    private scene: Phaser.Scene;
    private container: Phaser.GameObjects.Container;
    private backdrop: Phaser.GameObjects.Rectangle;
    private panel: Panel;
    private buttons: Button[];
    private escKey: Phaser.Input.Keyboard.Key | null;
    private options: Required<ModalOptions>;

    constructor(scene: Phaser.Scene, options?: ModalOptions) { ... }

    private create(): Phaser.GameObjects.Container { ... }
    close(): void { ... }

    static confirm(
        scene: Phaser.Scene,
        title: string,
        message: string,
        onConfirm: () => void,
        onCancel?: () => void
    ): Modal { ... }
}
```

---

#### 29–36. UI Panels (patrón similar)

Cada panel UI sigue el mismo patrón. Ejemplo genérico:

```typescript
// Imports de tipos + dependencias
import type { ... } from '../types/index.js';
import { Theme } from '../styles/theme.js';
import { UIBase } from './components/UIBase.js';  // si extiende UIBase

export class XxxPanel extends UIBase {  // o Phaser.Scene para Victory/Defeat
    // Propiedades privadas tipadas
    private someList: SomeType[] = [];

    constructor(scene: Phaser.Scene) { ... }

    // Métodos con parámetros y retornos tipados
    updateDisplay(): void { ... }
}
```

Archivos específicos y sus clases/herencias:

| Archivo | Clase | Extiende | Notas |
|---|---|---|---|
| `ui/Timeline.ts` | `Timeline` | — | Standalone, sin imports |
| `ui/ContextMenu.ts` | `ContextMenu` | — | Usa `MenuOption` interface |
| `ui/Inventory.ts` | `Inventory` | `UIBase` | Re-exporta `ITEM_DATABASE` |
| `ui/StatsPanel.ts` | `StatsPanel` | `UIBase` | Usa `scene.add.image` |
| `ui/SpellBook.ts` | `SpellBook` | — | NO extiende UIBase |
| `ui/MissionPanel.ts` | `MissionPanel` | `UIBase` | Usa `Mission` interface |
| `ui/VictoryPanel.ts` | `VictoryPanel` | `Phaser.Scene` | Recibe `VictoryData` |
| `ui/DefeatPanel.ts` | `DefeatPanel` | `Phaser.Scene` | Recibe `DefeatData` |

---

### FASE 6 — Components

Todos los components reciben `scene` (debe ser `IWorldScene`) en el constructor:

```typescript
import type { IWorldScene } from '../types/index.js';

export class XxxComponent {
    private scene: IWorldScene;
    constructor(scene: IWorldScene) { this.scene = scene; }
}
```

| Archivo | Clase | Notas |
|---|---|---|
| `components/BackgroundManager.ts` | `BackgroundManager` | Sin deps, sistema visual de nubes |
| `components/CameraController.ts` | `CameraController` | `fadeOut`/`fadeIn` retornan `Promise<void>` |
| `components/CombatController.ts` | `CombatController` | Depende de `CombatArena`, `Pathfinding` |
| `components/CombatResultsManager.ts` | `CombatResultsManager` | Depende de `LevelSystem` |
| `components/EntityManager.ts` | `EntityManager` | Depende de Player, NPC, EnemyGroup, etc. |
| `components/InputController.ts` | `InputController` | Accede a `scene.map`, `scene.player`, etc. |
| `components/PortalSystem.ts` | `PortalSystem` | Depende de `Pathfinding`, `GameState` |

---

### FASE 7 — Escenas

Todas extienden `Phaser.Scene`. El patrón base:

```typescript
import Phaser from 'phaser';

export class XxxScene extends Phaser.Scene {
    constructor() {
        super({ key: 'XxxScene' });
    }

    create(): void { ... }
    update(time: number, delta: number): void { ... }
}
```

**Notas especiales por escena:**

| Escena | Líneas | Notas |
|---|---|---|
| `LoginScene` | 200 | Usa DOM (`document.createElement`). Tipar `HTMLElement` refs. |
| `ServerSelectionScene` | 68 | La más simple. |
| `CharacterCreationScene` | 175 | Usa DOM, similar a Login. |
| `CharacterSelectionScene` | 379 | Usa Button, Panel, CharacterCard, Modal. |
| `MainMenu` | 391 | Solo visual, sin lógica de datos. |
| `PauseScene` | 200 | Menú de pausa con resume/options/quit. |
| `OptionsScene` | 411 | Contiene clase interna `KeyBindButton extends Phaser.GameObjects.Container`. Extraer a archivo propio o declararla inline. Usa `window.addEventListener`. |
| `GameHUD` | 280 | Overlay scene. Crea paneles UI. Usa `this.scene.get('WorldScene')`. |
| `CombatUI` | 674 | Spell bar, HP/PA/PM bars, keyboard shortcuts 1-0. |
| `WorldScene` | 713 | **LA MÁS COMPLEJA**. Importa 20+ módulos. Migrar al final. |

**`WorldScene`** necesita implementar `IWorldScene` y declarar todas las propiedades:

```typescript
import type { IWorldScene } from '../types/index.js';

export class WorldScene extends Phaser.Scene implements IWorldScene {
    map!: IsometricMap;
    player!: Player;
    enemies: EnemyGroup[] = [];
    npcs: NPC[] = [];
    turnManager!: TurnManager;
    pathfinding!: Pathfinding;
    combatController!: CombatController;
    combatArena!: CombatArena;
    summons: Summon[] = [];
    spellManager!: SpellManager;
    audioManager!: AudioManager;
    inventory!: InventoryManager;
    // ... etc.
}
```

---

### FASE 8 — Entry Point y Barrels

#### Barrels (`*/index.js` → `*/index.ts`)

Simplemente renombrar y mantener los re-exports:

```typescript
// core/index.ts
export { GameState, gameData } from './GameState.js';
export { EventBus, GameEvents } from './EventBus.js';
export { IsometricMap } from './IsometricMap.js';
// etc.
```

#### `main.js` → `main.ts`

```typescript
import Phaser from 'phaser';
import RexUIPlugin from 'phaser3-rex-plugins/templates/ui/ui-plugin.js';

// Scenes
import { LoginScene } from './scenes/LoginScene.js';
// ... etc.

declare global {
    interface Window {
        Phaser: typeof Phaser;
    }
}

window.Phaser = Phaser;

const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    // ...
};

const game = new Phaser.Game(config);
```

> **Nota**: `phaser3-rex-plugins` puede no tener tipos. Si no los tiene, crear un archivo `src/types/rex-ui.d.ts`:
> ```typescript
> declare module 'phaser3-rex-plugins/templates/ui/ui-plugin.js' {
>     const RexUIPlugin: any;
>     export default RexUIPlugin;
> }
> ```

---

### FASE 9 — Verificación final y limpieza

Checklist recomendada:

```bash
npx tsc --noEmit
npx vite build
```

Smoke tests mínimos:

- Login/registro (Firebase Auth)
- Crear personaje y volver a selección
- Entrar a `WorldScene` con personaje seleccionado
- Abrir/cerrar `Inventory`, `StatsPanel`, `SpellBook`, `MissionPanel`
- Iniciar combate, usar hechizos, terminar turno, cerrar combate

Si aparecen errores, corregirlos antes de continuar con optimizaciones o `strict: true`.

---

## 6. Riesgos y Consideraciones

### 🔴 Críticos

| Riesgo | Descripción | Solución |
|---|---|---|
| **Dependencia circular** | `Spell.js` ↔ `ClassSpells.js` se importan mutuamente | Migrar ambos a la vez. La separación de `SpellConstants.ts` ya mitiga parte del problema. |
| **`this.scene.*` dinámico** | Components acceden a `scene.player`, `scene.map`, etc. | Usar `IWorldScene` interface para tipar el scene en components. |
| **`strict: false`** | Muchos errores ocultos por no tener strict | **No activar strict durante la migración**, hacerlo después como fase separada. |
| **`any` en tipos existentes** | `TurnOrderEntry.entity: any`, `SummonConfig.owner: any` | Reemplazar `any` por `BaseEntity` una vez que la clase esté migrada. |

### 🟡 Moderados

| Riesgo | Solución |
|---|---|
| RexUIPlugin sin tipos | Crear archivo `.d.ts` con declaración `any` |
| DOM manipulation en Login/CharacterCreation | Tipar `HTMLElement`, usar `as HTMLInputElement` para inputs |
| `window.Phaser` global | Declarar en `declare global` block |
| `window.GameTheme` global | Ya manejado con `(window as any)` |

### 🟢 Menores

| Riesgo | Solución |
|---|---|
| Barrel files (`index.js`) | Renombrar al final, verificar que Vite resuelve |
| JSON imports (`items.json`, `spells.json`) | `resolveJsonModule: true` ya está en tsconfig |
| Firebase types | Firebase v9+ tiene excelentes tipos TS nativos |

---

## 7. Checklist Final

### Antes de empezar
- [ ] Añadir tipos nuevos a `src/types/index.ts` (sección 3)
- [ ] Crear `src/types/rex-ui.d.ts` para RexUIPlugin
- [ ] Verificar que `npx vite build` funciona (baseline)

### Por cada archivo migrado
- [ ] Renombrar `.js` → `.ts`
- [ ] Añadir `import type { ... }` de tipos necesarios
- [ ] Tipar todas las propiedades de clase (públicas y privadas)
- [ ] Tipar parámetros de constructor y métodos
- [ ] Tipar retornos de métodos
- [ ] Usar `!` (definite assignment) para props inicializadas en `create()` en vez de constructor
- [ ] Verificar que no hay errores: `npx tsc --noEmit`
- [ ] Verificar que el build funciona: `npx vite build`
- [ ] **No cambiar ningún import en otros archivos** (el plugin jsToTsResolve lo maneja)

### Después de migrar todo
- [ ] Borrar la propiedad `allowJs: true` del tsconfig
- [ ] Cambiar `checkJs: false` a `checkJs: true` (o borrarlo)
- [ ] Considerar activar `strict: true` gradualmente
- [ ] Reemplazar todos los `any` restantes por tipos concretos
- [ ] Actualizar `IWorldScene` para usar tipos concretos en vez de `any`
- [ ] Limpiar las declaraciones `declare module` temporales
- [ ] Verificar build final limpio (`npx tsc --noEmit`, `npx vite build`)
- [ ] Completar smoke tests funcionales de la Fase 9

### Conteo total

| Categoría | Archivos | Estado |
|---|---|---|
| Types/Config | 8 | ✅ Ya en TypeScript |
| Fase 1 — Datos puros | 5 | ✅ Completado |
| Fase 2 — Core | 5 | ✅ Completado |
| Fase 3 — Entidades | 6 | ⬜ Pendiente |
| Fase 4 — Sistemas/Servicios | 7 | ⬜ Pendiente |
| Fase 5 — UI Components | 13 | ⬜ Pendiente |
| Fase 6 — Components | 7 | ⬜ Pendiente |
| Fase 7 — Escenas | 10 | ⬜ Pendiente |
| Fase 8 — Barrels + main | 7 | ⬜ Pendiente |
| Fase 9 — Verificación final | 1 | ⬜ Pendiente |
| **TOTAL** | **68** | **18/68 completados** |
