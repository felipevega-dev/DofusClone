/**
 * PortalSystem
 * Manages portal tiles and zone transitions
 */
import type Phaser from 'phaser';
import { GameState, gameData } from '../core/GameState.js';
import { Pathfinding } from '../utils/Pathfinding.js';

export class PortalSystem {
    scene: any;
    portalTiles: Array<{ x: number; y: number; direction: string; label: string }>;
    portalGraphics: Phaser.GameObjects.GameObject[];

    constructor(scene) {
        this.scene = scene;
        this.portalTiles = [];
        this.portalGraphics = [];
    }

    /**
     * Create portal tiles based on zone position
     */
    createPortalTiles() {
        if (this.scene.isContinuousWorld) return;
        // Clear existing portals
        this.clearPortals();

        const zone = this.scene.worldMap.getCurrentZone();
        const zoneX = this.scene.worldMap.currentX;
        const zoneY = this.scene.worldMap.currentY;

        // North portal (if zone exists above)
        if (zoneY > 0) {
            this.addPortal(5, 0, 'north', '⬆️ Norte');
            this.addPortal(6, 0, 'north', '⬆️ Norte');
        }

        // South portal
        if (zoneY < 2) {
            this.addPortal(5, 11, 'south', '⬇️ Sur');
            this.addPortal(6, 11, 'south', '⬇️ Sur');
        }

        // West portal
        if (zoneX > 0) {
            this.addPortal(0, 5, 'west', '⬅️ Oeste');
            this.addPortal(0, 6, 'west', '⬅️ Oeste');
        }

        // East portal
        if (zoneX < 2) {
            this.addPortal(11, 5, 'east', '➡️ Este');
            this.addPortal(11, 6, 'east', '➡️ Este');
        }
    }

    /**
     * Add a single portal tile
     * @param {Number} x - Grid X position
     * @param {Number} y - Grid Y position
     * @param {String} direction - Portal direction
     * @param {String} label - Portal label
     */
    addPortal(x, y, direction, label) {
        const map = this.scene.map;

        // Ensure tile is walkable and clear obstacles
        map.walkableMatrix[y][x] = 1;

        // Remove any existing obstacle at this position
        if (map.obstacles) {
            const obstacleIndex = map.obstacles.findIndex(obs => obs.x === x && obs.y === y);
            if (obstacleIndex > -1) {
                const obstacle = map.obstacles[obstacleIndex];
                if (obstacle.graphics) {
                    obstacle.graphics.destroy();
                }
                map.obstacles.splice(obstacleIndex, 1);
            }
        }

        this.portalTiles.push({ x, y, direction, label });

        // Visual representation
        const { x: isoX, y: isoY } = map.cartesianToIsometric(x, y);

        const portalGraphic = this.scene.add.graphics();
        portalGraphic.fillStyle(0x8855ff, 0.4);
        portalGraphic.beginPath();
        portalGraphic.moveTo(isoX, isoY - map.tileHeight / 2);
        portalGraphic.lineTo(isoX + map.tileWidth / 2, isoY);
        portalGraphic.lineTo(isoX, isoY + map.tileHeight / 2);
        portalGraphic.lineTo(isoX - map.tileWidth / 2, isoY);
        portalGraphic.closePath();
        portalGraphic.fillPath();
        portalGraphic.setDepth(10);

        // Pulsing animation
        this.scene.tweens.add({
            targets: portalGraphic,
            alpha: 0.2,
            duration: 800,
            yoyo: true,
            repeat: -1
        });

        // Icon
        const icon = this.scene.add.image(isoX, isoY, 'icon_map_transition')
            .setOrigin(0.5)
            .setDepth(11);

        // Adapt to tile size
        icon.setDisplaySize(map.tileWidth, map.tileHeight);

        this.portalGraphics.push(portalGraphic, icon);
    }

    /**
     * Check if player is on a portal
     * @param {Object} playerPos - Player position {gridX, gridY}
     * @returns {Object|null} Portal data or null
     */
    checkPortalTransition(playerPos) {
        if (gameData.currentState !== GameState.EXPLORATION) return null;

        const portal = this.portalTiles.find(p =>
            p.x === playerPos.gridX && p.y === playerPos.gridY
        );

        if (portal) {
            console.log(`[PortalSystem] Portal detected at (${playerPos.gridX}, ${playerPos.gridY}) -> ${portal.direction}`);
            return portal;
        }

        return null;
    }

    /**
     * Execute zone transition
     * @param {String} direction - Direction to move
     */
    transitionToZone(direction) {
        const oppositeDir = {
            north: 'south', south: 'north',
            west: 'east', east: 'west'
        };

        this.scene.cameras.main.fadeOut(300);

        this.scene.cameras.main.once('camerafadeoutcomplete', () => {
            // Change zone
            this.scene.worldMap.moveToZone(direction);

            // Recreate map
            this.scene.createExplorationMap();

            // Entry position
            const entry = this.getEntryPosition(oppositeDir[direction]);
            this.scene.player.gridX = entry.x;
            this.scene.player.gridY = entry.y;
            this.scene.player.map = this.scene.map;
            this.scene.player.updateVisualPosition();

            // Spawn new enemies using EntityManager
            const zone = this.scene.worldMap.getCurrentZone();
            this.scene.enemyGroups = this.scene.entityManager.spawnEnemyGroupsForZone(zone, this.scene.map);

            // Spawn NPCs using EntityManager
            this.scene.npcs = this.scene.entityManager.spawnNPCsForZone(
                this.scene.worldMap.currentX,
                this.scene.worldMap.currentY,
                this.scene.map
            );

            // Update systems
            this.scene.pathfinding = new Pathfinding(this.scene.map);
            this.scene.spellManager.map = this.scene.map;

            // UI
            this.scene.events.emit('update-hud-zone', this.scene.worldMap.getCurrentZone().name);
            this.scene.worldMap.showZoneName();

            this.scene.cameras.main.fadeIn(300);

            // Center camera using CameraController
            this.scene.cameraController.centerCameraOnMap();
        });
    }

    /**
     * Get entry position based on direction
     * @param {String} fromDirection - Direction coming from
     * @returns {Object} Position {x, y}
     */
    getEntryPosition(fromDirection) {
        switch (fromDirection) {
            case 'north': return { x: 5, y: 1 };
            case 'south': return { x: 5, y: 10 };
            case 'west': return { x: 1, y: 5 };
            case 'east': return { x: 10, y: 5 };
            default: return { x: 6, y: 6 };
        }
    }

    /**
     * Clear all portals
     */
    clearPortals() {
        for (const graphic of this.portalGraphics) {
            if (graphic && graphic.destroy) {
                graphic.destroy();
            }
        }
        this.portalGraphics = [];
        this.portalTiles = [];
    }

    /**
     * Clean up resources
     */
    destroy() {
        this.clearPortals();
    }
}
