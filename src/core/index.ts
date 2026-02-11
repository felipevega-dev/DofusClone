/**
 * index.js - Re-exports de módulos core
 * Facilita imports centralizados
 */

// Estado y eventos
export { GameState, gameData } from './GameState.js';
export { EventBus, GameEvents } from './EventBus.js';

// Mapa
export { IsometricMap } from './IsometricMap.js';
export { CombatArena } from './CombatArena.js';
export { WorldMap } from './WorldMap.js';

// Hechizos
export { Spell, createSpellFromId, Elements, AreaPatterns } from './Spell.js';
export { Elements as SpellElements, AreaPatterns as SpellAreaPatterns } from './SpellConstants.js';

// Items
export { ITEM_DATABASE } from './ItemDatabase.js';
