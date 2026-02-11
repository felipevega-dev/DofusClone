/**
 * InputController
 * Manages all input handling: clicks, hover, and keyboard
 */
import type Phaser from 'phaser';
import { GameState, gameData } from '../core/GameState.js';

export class InputController {
    scene: any;
    selectedSpellIndex: number;
    pathPreview: Phaser.GameObjects.Graphics | null;
    hoverHighlight: Phaser.GameObjects.GameObject | null;
    aoeHighlights: Phaser.GameObjects.GameObject[];

    constructor(scene) {
        this.scene = scene;
        this.selectedSpellIndex = -1;
        this.pathPreview = null;
        this.hoverHighlight = null;
        this.aoeHighlights = [];
    }

    /**
     * Setup input listeners
     */
    setupInput() {
        // Mouse input
        this.scene.input.on('pointerdown', (pointer) => {
            if (this.isUIPanelVisible()) return;
            if (pointer.event && pointer.event.defaultPrevented) return;
            this.handleClick(pointer.worldX, pointer.worldY);
        });

        this.scene.input.on('pointermove', (pointer) => {
            if (this.isUIPanelVisible()) return;
            this.handleHover(pointer.worldX, pointer.worldY);
        });

        // Graphics for previews
        this.pathPreview = this.scene.add.graphics().setDepth(500);

        // Keyboard bindings
        this.updateKeyBindings();
    }

    /**
     * Update keyboard bindings
     */
    updateKeyBindings() {
        // Clear previous listeners to avoid duplicates
        this.scene.input.keyboard.removeAllListeners('keydown');

        const keys = gameData.keyBindings;

        // Spell hotkeys
        this.scene.input.keyboard.on(`keydown-${keys.SPELL_1}`, () => this.selectSpell(0));
        this.scene.input.keyboard.on(`keydown-${keys.SPELL_2}`, () => this.selectSpell(1));
        this.scene.input.keyboard.on(`keydown-${keys.SPELL_3}`, () => this.selectSpell(2));
        this.scene.input.keyboard.on(`keydown-${keys.SPELL_4}`, () => this.selectSpell(3));

        // Map (M)
        this.scene.input.keyboard.on('keydown-M', () => {
            if (this.scene.isContinuousWorld) return;
            if (this.scene.worldMap) {
                this.scene.worldMap.toggleFullMap();
            }
        });

        // ESC (Pause)
        this.scene.input.keyboard.on(`keydown-${keys.PAUSE}`, () => {
            // If full map is visible, ESC closes it
            if (this.scene.worldMap && this.scene.worldMap.isFullMapVisible) {
                this.scene.worldMap.hideFullMap();
                return;
            }
            if (this.selectedSpellIndex !== -1) {
                this.cancelSpell();
                return;
            }
            this.scene.scene.launch('PauseScene');
            this.scene.scene.pause();
        });
    }

    /**
     * Handle click input
     * @param {Number} screenX - Screen X coordinate
     * @param {Number} screenY - Screen Y coordinate
     */
    handleClick(screenX, screenY) {
        if (this.isUIPanelVisible()) return;

        // Convert screen to grid
        const gridPos = this.scene.map.isometricToCartesian(screenX, screenY);
        if (!this.scene.map.isInBounds(gridPos.x, gridPos.y)) return;

        // COMBAT LOGIC
        if (gameData.currentState === GameState.COMBAT) {
            this.handleCombatClick(gridPos.x, gridPos.y);
            return;
        }

        // EXPLORATION LOGIC
        this.handleExplorationClick(gridPos.x, gridPos.y);
    }

    /**
     * Handle combat click
     * @param {Number} gridX - Grid X coordinate
     * @param {Number} gridY - Grid Y coordinate
     */
    handleCombatClick(gridX, gridY) {
        // During preparation, only allow positioning in blue tiles
        if (this.scene.turnManager.isPreparation) {
            if (this.scene.combatController.combatArena && !this.scene.combatController.combatArena.isValidPlayerSpawn(gridX, gridY)) {
                console.log('[InputController] You can only position in blue tiles during preparation');
                return;
            }

            if (!this.scene.map.isWalkable(gridX, gridY)) {
                console.log('[InputController] Tile not walkable during prep:', gridX, gridY);
                return;
            }

            this.scene.player.gridX = gridX;
            this.scene.player.gridY = gridY;
            this.scene.player.updateVisualPosition();
            this.scene.updatePlayerHealthBar();
            console.log('[InputController] Positioned at:', gridX, gridY);
            return;
        }

        // Spell casting
        if (this.selectedSpellIndex >= 0) {
            console.log('[InputController] Attempting to cast spell index:', this.selectedSpellIndex);
            const success = this.scene.spellManager.castSpell(
                this.scene.player,
                gridX,
                gridY,
                this.scene.entities
            );

            if (success) {
                this.cancelSpell();
                this.scene.updatePlayerHealthBar();
                this.scene.timeline.updateEntityHP(this.scene.player);
                this.scene.audioManager.playEventTone('spell');
            } else {
                console.log('[InputController] Spell cast failed (out of range/AP?)');
            }
            return;
        }

        // Movement
        if (!this.scene.map.isWalkable(gridX, gridY)) return;

        const entityAt = this.scene.entities.find(e => e.gridX === gridX && e.gridY === gridY);
        if (entityAt) return;

        const blocked = this.scene.getOccupiedTiles([this.scene.player]);
        const path = this.scene.pathfinding.findPath(
            this.scene.player.gridX, this.scene.player.gridY,
            gridX, gridY,
            { allowDiagonal: false, blocked }
        );

        if (path && path.length > 0) {
            const steps = Math.min(path.length, this.scene.player.stats.currentPM);
            const trimmed = path.slice(0, steps);
            if (trimmed.length > 0) {
                this.scene.player.moveTo(trimmed).then(() => {
                    this.scene.updatePlayerHealthBar();
                });
            }
        }
    }

    /**
     * Handle exploration click
     * @param {Number} gridX - Grid X coordinate
     * @param {Number} gridY - Grid Y coordinate
     */
    handleExplorationClick(gridX, gridY) {
        if (!this.scene.map.isWalkable(gridX, gridY)) return;

        const entityAt = this.scene.entities.find(e => e.gridX === gridX && e.gridY === gridY);
        if (entityAt) return;

        const path = this.scene.pathfinding.findPath(
            this.scene.player.gridX, this.scene.player.gridY,
            gridX, gridY
        );

        if (path && path.length > 0) {
            this.scene.player.moveTo(path).then(() => {
                this.scene.updatePlayerHealthBar();

                // Check portal transition
                const portal = this.scene.portalSystem.checkPortalTransition(this.scene.player);
                if (portal) {
                    this.scene.portalSystem.transitionToZone(portal.direction);
                }
            });
        }
    }

    /**
     * Handle hover input
     * @param {Number} screenX - Screen X coordinate
     * @param {Number} screenY - Screen Y coordinate
     */
    handleHover(screenX, screenY) {
        if (this.isUIPanelVisible()) return;
        const gridPos = this.scene.map.isometricToCartesian(screenX, screenY);

        this.clearPreviews();

        if (gameData.currentState !== GameState.COMBAT) return;
        if (this.scene.turnManager.isPreparation) return;

        if (!this.scene.map.isInBounds(gridPos.x, gridPos.y)) return;

        // Spell AOE preview
        if (this.selectedSpellIndex >= 0) {
            const spell = this.scene.playerSpells[this.selectedSpellIndex];
            if (spell) {
                const inRange = spell.isInRange(this.scene.player.gridX, this.scene.player.gridY, gridPos.x, gridPos.y);

                if (inRange) {
                    // Show full AOE
                    const affectedCells = spell.getAffectedCells(gridPos.x, gridPos.y, this.scene.player.gridX, this.scene.player.gridY);

                    for (const cell of affectedCells) {
                        if (this.scene.map.isInBounds(cell.x, cell.y)) {
                            const highlight = this.scene.map.highlightTile(cell.x, cell.y, spell.color);
                            highlight.alpha = 0.5;
                            this.aoeHighlights.push(highlight);
                        }
                    }

                    // Highlight center (target) stronger
                    if (this.scene.map.isInBounds(gridPos.x, gridPos.y)) {
                        this.hoverHighlight = this.scene.map.highlightTile(gridPos.x, gridPos.y, spell.color);
                    }
                } else {
                    this.hoverHighlight = this.scene.map.highlightTile(gridPos.x, gridPos.y, 0x666666);
                }
            }
            return;
        }

        // Portal check
        const portal = this.scene.portalSystem.portalTiles.find(p => p.x === gridPos.x && p.y === gridPos.y);

        const entityAt = this.scene.entities.find(e => e.gridX === gridPos.x && e.gridY === gridPos.y);
        if (entityAt) {
            this.hoverHighlight = this.scene.map.highlightTile(gridPos.x, gridPos.y, 0xff0000);
            return;
        }

        if (this.scene.map.isWalkable(gridPos.x, gridPos.y)) {
            const color = portal ? 0xaa77ff : 0x00ffff;
            this.hoverHighlight = this.scene.map.highlightTile(gridPos.x, gridPos.y, color);

            if (!this.scene.player.isMoving) {
                const blocked = this.scene.getOccupiedTiles([this.scene.player]);
                const path = this.scene.pathfinding.findPath(
                    this.scene.player.gridX, this.scene.player.gridY,
                    gridPos.x, gridPos.y,
                    { allowDiagonal: false, blocked }
                );
                if (path) this.drawPathPreview(path);
            }
        } else {
            this.hoverHighlight = this.scene.map.highlightTile(gridPos.x, gridPos.y, 0xff0000);
        }
    }

    /**
     * Draw path preview
     * @param {Array} path - Path array
     */
    drawPathPreview(path) {
        if (!path || path.length === 0) return;

        const inCombat = gameData.currentState === GameState.COMBAT;

        if (!inCombat) {
            const color = 0xffff00;
            let prevPos = this.scene.map.cartesianToIsometric(this.scene.player.gridX, this.scene.player.gridY);

            for (let i = 0; i < path.length; i++) {
                const pos = this.scene.map.cartesianToIsometric(path[i].x, path[i].y);
                this.pathPreview.fillStyle(color, 0.6);
                this.pathPreview.fillCircle(pos.x, pos.y, 4);
                this.pathPreview.lineStyle(2, color, 0.4);
                this.pathPreview.lineBetween(prevPos.x, prevPos.y, pos.x, pos.y);
                prevPos = pos;
            }
            return;
        }

        const tileW = this.scene.map.tileWidth;
        const tileH = this.scene.map.tileHeight;

        for (let i = 0; i < path.length; i++) {
            const pos = this.scene.map.cartesianToIsometric(path[i].x, path[i].y);
            const stepColor = i >= this.scene.player.stats.currentPM ? 0x666666 : 0xffa500;

            this.pathPreview.fillStyle(stepColor, 0.35);
            this.pathPreview.lineStyle(2, stepColor, 0.7);
            this.pathPreview.beginPath();
            this.pathPreview.moveTo(pos.x, pos.y - tileH / 2);
            this.pathPreview.lineTo(pos.x + tileW / 2, pos.y);
            this.pathPreview.lineTo(pos.x, pos.y + tileH / 2);
            this.pathPreview.lineTo(pos.x - tileW / 2, pos.y);
            this.pathPreview.closePath();
            this.pathPreview.fillPath();
            this.pathPreview.strokePath();
        }
    }

    /**
     * Clear all previews
     */
    clearPreviews() {
        if (this.pathPreview) {
            this.pathPreview.clear();
        }
        if (this.hoverHighlight) {
            this.hoverHighlight.destroy();
            this.hoverHighlight = null;
        }
        if (this.aoeHighlights) {
            this.aoeHighlights.forEach(h => h.destroy());
            this.aoeHighlights = [];
        }
    }

    /**
     * Select spell by index
     * @param {Number} index - Spell index
     */
    selectSpell(index) {
        if (gameData.currentState !== GameState.COMBAT) return;
        if (!this.scene.turnManager.isPlayerTurn()) return;

        const spell = this.scene.playerSpells[index];
        if (!spell) return;

        if (this.scene.player.stats.currentPA < spell.paCost) return;

        this.selectedSpellIndex = index;
        this.scene.spellManager.selectSpell(spell);
        this.scene.spellManager.showRange(this.scene.player.gridX, this.scene.player.gridY, spell);

        this.scene.spellText.setText(`${spell.icon} ${spell.name} (${spell.paCost}PA)`);
        this.scene.spellText.setVisible(true);

        this.scene.events.emit('spell-selected', { index, spell });
    }

    /**
     * Cancel spell selection
     */
    cancelSpell() {
        this.selectedSpellIndex = -1;
        this.scene.spellManager.cancelSpell();
        this.scene.spellText.setVisible(false);
        this.scene.events.emit('spell-cancelled');
    }

    /**
     * Check if UI panel is visible
     * @returns {Boolean} True if panel is visible
     */
    isUIPanelVisible() {
        if (this.scene.isInputBlocked) return true;
        const hud = this.scene.scene.get('GameHUD');
        if (!hud) return false;

        return (
            hud.inventory?.isVisible ||
            hud.statsPanel?.isVisible ||
            hud.spellBook?.isVisible ||
            this.scene.dialogueSystem?.isVisible ||
            this.scene.shopSystem?.isVisible
        );
    }

    /**
     * Clean up resources
     */
    destroy() {
        this.clearPreviews();
        if (this.pathPreview) {
            this.pathPreview.destroy();
            this.pathPreview = null;
        }
    }
}
