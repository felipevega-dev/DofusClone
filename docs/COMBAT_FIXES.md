# Combat Fixes

## Status
- [x] Player turn never arrives: normalize turn order entries to real entities so `isAI` and turn events resolve correctly.
- [x] Movement preview during preparation: disable combat hover previews while positioning.
- [x] Spell bar empty in combat: load equipped spells before preparation UI and refresh on `spells-changed`.
- [x] `selectSpell` / `cancelSpell` missing on WorldScene: add wrappers to InputController.
- [x] Enemies and player pass through each other: pathfinding now respects occupied tiles.
- [x] Diagonal movement in combat: disabled diagonals in combat pathfinding (corners cost 2 via orthogonal path).
- [x] End turn errors: `cancelSpell` wrapper prevents crash on end turn.

## Changes Applied
- Normalize turn order entries to BaseEntity instances to keep turn ownership correct.
- Add occupied-tile tracking in WorldScene and use it in combat pathfinding.
- Use non-diagonal pathfinding in combat for player, enemies, and summons.
- Disable hover previews in preparation phase.
- Update CombatUI to refresh spell slots when equipped spells change.
- Ensure equipped spells are loaded before preparation UI builds the spell bar.

## Files Updated
- src/utils/Pathfinding.ts
- src/managers/TurnManager.ts
- src/scenes/WorldScene.ts
- src/components/InputController.ts
- src/entities/Enemy.ts
- src/entities/Summon.ts
- src/components/CombatController.ts
- src/scenes/CombatUI.ts

## Notes
- If you want diagonal movement in combat with cost 2 instead of fully disabling it, we can add weighted diagonal costs and keep the same blocked-tile logic.
