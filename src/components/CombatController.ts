/**
 * CombatController
 * Manages combat flow, arena setup, and combat state transitions
 */
import { CombatArena } from '../core/CombatArena.js';
import { Pathfinding } from '../utils/Pathfinding.js';
import { GameState, gameData } from '../core/GameState.js';

export class CombatController {
    scene: any;
    combatArena: CombatArena | null;
    currentCombatGroup: any;
    lastExplorationPosition: { x: number; y: number } | null;
    combatStartTime: number | null;

    constructor(scene) {
        this.scene = scene;
        this.combatArena = null;
        this.currentCombatGroup = null;
        this.lastExplorationPosition = null;
        this.combatStartTime = null;
    }

    /**
     * Start combat approach sequence
     * @param {EnemyGroup} group - Enemy group to attack
     */
    startCombatApproach(group) {
        // Find adjacent walkable tile
        const adjacents = [
            { x: group.gridX - 1, y: group.gridY },
            { x: group.gridX + 1, y: group.gridY },
            { x: group.gridX, y: group.gridY - 1 },
            { x: group.gridX, y: group.gridY + 1 }
        ].filter(p => this.scene.map.isWalkable(p.x, p.y));

        if (adjacents.length === 0) return;

        // Find best path
        let bestPath = null;
        for (const pos of adjacents) {
            const path = this.scene.pathfinding.findPath(
                this.scene.player.gridX, this.scene.player.gridY,
                pos.x, pos.y
            );
            if (path && (!bestPath || path.length < bestPath.length)) {
                bestPath = path;
            }
        }

        if (bestPath) {
            this.scene.player.moveTo(bestPath).then(() => {
                this.scene.updatePlayerHealthBar();
                this.enterCombatArena(group);
            });
        } else {
            // Already adjacent
            this.enterCombatArena(group);
        }
    }

    /**
     * Enter combat arena
     * @param {EnemyGroup} group - Enemy group to fight
     */
    enterCombatArena(group) {
        this.scene.explorationPlayerPos = { x: this.scene.player.gridX, y: this.scene.player.gridY };
        this.lastExplorationPosition = { x: this.scene.player.gridX, y: this.scene.player.gridY };
        this.combatStartTime = Date.now();

        this.scene.cameras.main.stopFollow();

        // Hide exploration UI
        this.scene.events.emit('exploration-ui-visible', false);

        // Hide ALL enemy groups (only attacked group will be visible in combat)
        for (const g of this.scene.enemyGroups) {
            g.hide();
        }

        // Create combat arena
        this.combatArena = new CombatArena(this.scene, 12, 12);
        const anchor = this.scene.isContinuousWorld && this.scene.player?.graphics
            ? { worldX: this.scene.player.graphics.x, worldY: this.scene.player.graphics.y }
            : null;
        const arenaMap = anchor ? this.combatArena.create(anchor) : this.combatArena.create();

        // Switch active map
        this.scene.map = arenaMap;
        this.scene.pathfinding = new Pathfinding(this.scene.map);
        this.scene.spellManager.map = this.scene.map;

        // Center camera on arena (solo fuera de mundo continuo)
        if (!this.scene.isContinuousWorld) {
            this.scene.cameraController.centerCameraOnArena();
        }

        // Show preparation zones FIRST (before positioning entities)
        this.combatArena.showPreparationZones();

        // Position player in blue zone
        const playerSpawn = this.combatArena.getPlayerSpawn();
        this.scene.player.gridX = playerSpawn.x;
        this.scene.player.gridY = playerSpawn.y;
        this.scene.player.map = this.scene.map;
        this.scene.player.updateVisualPosition();

        // Create enemies in arena (in red zones)
        this.currentCombatGroup = group;
        const enemySpawns = this.combatArena.getEnemySpawns(group.groupSize);
        this.scene.enemies = group.spawnEnemiesForCombat(enemySpawns.map(s => ({ x: s.x, y: s.y })), this.scene.map);

        // Update enemy maps
        for (const enemy of this.scene.enemies) {
            enemy.map = this.scene.map;
            enemy.updateVisualPosition();
        }

        this.scene.defeatedEnemies = [];
        this.scene.entities = [this.scene.player, ...this.scene.enemies, ...this.scene.summons];

        if (this.scene.timeline) {
            this.scene.timeline.init(this.scene.entities);
        }

        // Preparation events (zones already visible)
        this.scene.events.once('combat-started', () => {
            if (this.combatArena) this.combatArena.hidePreparationZones();
        });

        // Update spells from spellbook before preparation UI builds slots
        this.scene.playerSpells = this.scene.spellBook.getEquippedSpells();
        this.scene.events.emit('spells-changed', this.scene.playerSpells);

        // Start combat (TurnManager starts preparation)
        this.scene.turnManager.startCombat(this.scene.entities);

        this.scene.stateText.setText('⚔️ COMBATE');
        gameData.setState(GameState.COMBAT);

        console.log('[CombatController] Entering combat arena (Preparation Phase)');
        console.log('[CombatController] Enemies spawned:', this.scene.enemies.map(e => ({ x: e.gridX, y: e.gridY, name: e.name })));
    }

    /**
     * Finish preparation phase
     */
    finishPreparation() {
        this.scene.turnManager.finishPreparation();
    }

    /**
     * Exit combat arena and return to exploration
     * @param {Boolean} restoreEnemyGroup - Whether to restore defeated enemy group
     */
    exitCombatArena(restoreEnemyGroup = false) {
        if (this.scene.timeline) {
            this.scene.timeline.hide();
            this.scene.timeline.clear();
        }

        // Recreate exploration map
        this.scene.createExplorationMap();

        // Restore position
        if (this.scene.explorationPlayerPos) {
            this.scene.player.gridX = this.scene.explorationPlayerPos.x;
            this.scene.player.gridY = this.scene.explorationPlayerPos.y;
        }
        this.scene.player.map = this.scene.map;
        this.scene.player.updateVisualPosition();
        if (this.scene.enableExplorationCameraFollow) {
            this.scene.enableExplorationCameraFollow();
        }

        // Pathfinding
        this.scene.pathfinding = new Pathfinding(this.scene.map);
        this.scene.spellManager.map = this.scene.map;

        // Show remaining groups
        for (const g of this.scene.enemyGroups) {
            // If we lost, also show the group that defeated us
            if (restoreEnemyGroup || g !== this.currentCombatGroup) {
                g.show();
            }
        }

        // Update state
        const zoneLabel = this.scene.isContinuousWorld ? 'Mundo Abierto' : this.scene.worldMap.getCurrentZone().name;
        this.scene.stateText.setText(`Zona: ${zoneLabel}`);
        gameData.setState(GameState.EXPLORATION);

        this.combatArena = null;

        // Show exploration UI
        this.scene.events.emit('exploration-ui-visible', true);
    }

    /**
     * Finish combat and cleanup
     */
    finishCombat() {
        // Remove defeated group
        if (this.currentCombatGroup) {
            const idx = this.scene.enemyGroups.indexOf(this.currentCombatGroup);
            if (idx > -1) this.scene.enemyGroups.splice(idx, 1);
            this.currentCombatGroup.destroy();
            this.currentCombatGroup = null;
        }

        // Return to exploration
        this.exitCombatArena();

        this.scene.updatePlayerInfo();
        this.scene.defeatedEnemies = [];
        this.scene.enemies = [];
        this.scene.entities = [this.scene.player];
    }

    /**
     * Get combat duration
     * @returns {Number} Duration in milliseconds
     */
    getCombatDuration() {
        return Date.now() - (this.combatStartTime || Date.now());
    }

    /**
     * Clean up resources
     */
    destroy() {
        if (this.combatArena) {
            this.combatArena.destroy();
            this.combatArena = null;
        }
        this.currentCombatGroup = null;
        this.scene = null;
        this.lastExplorationPosition = null;
        console.log('[CombatController] Destroyed');
    }
}
