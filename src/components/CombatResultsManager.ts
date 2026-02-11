/**
 * CombatResultsManager
 * Manages combat outcomes: victory and defeat screens
 */
import { calculateCombatRewards } from '../systems/LevelSystem.js';

export class CombatResultsManager {
    scene: any;

    constructor(scene) {
        this.scene = scene;
    }

    /**
     * Show victory screen with rewards
     */
    showRewardsScreen() {
        const rewards = calculateCombatRewards(this.scene.player, this.scene.defeatedEnemies, this.scene.levelSystem);

        this.scene.player.kamas = (this.scene.player.kamas || 0) + rewards.kamas;

        // Use new gainExperience method that automatically saves to Firebase
        const xpResult = this.scene.player.gainExperience(rewards.xp);
        const levelsGained = xpResult.leveledUp ? (xpResult.newLevel - (this.scene.player.stats.level - 1)) : 0;

        // Add drops to inventory (inventory is in GameHUD scene)
        if (rewards.drops && rewards.drops.length > 0) {
            const hud = this.scene.scene.get('GameHUD');
            if (hud && hud.inventory) {
                // Filter out any undefined or invalid items
                const validDrops = rewards.drops.filter(item => item && item.id && item.name);

                validDrops.forEach(item => {
                    try {
                        hud.inventory.addItem(item);
                    } catch (error) {
                        console.error('[CombatResultsManager] Error adding item to inventory:', item, error);
                    }
                });
            }
        }

        // Data for panel
        const duration = this.scene.combatController.getCombatDuration();
        const rounds = this.scene.turnManager ? this.scene.turnManager.roundNumber : 1;

        // Launch victory panel
        this.scene.scene.launch('VictoryPanel', {
            worldScene: this.scene,
            xp: rewards.xp,
            kamas: rewards.kamas,
            drops: rewards.drops,
            enemiesDefeated: rewards.enemiesDefeated,
            duration: duration,
            rounds: rounds,
            levelsGained: levelsGained,
            player: this.scene.player,
            enemies: this.scene.combatParticipants?.enemies || []
        });
    }

    /**
     * Show defeat screen
     */
    showDefeatScreen() {
        const duration = this.scene.combatController.getCombatDuration();
        const rounds = this.scene.turnManager ? this.scene.turnManager.roundNumber : 1;

        // Launch defeat panel
        this.scene.scene.launch('DefeatPanel', {
            worldScene: this.scene,
            duration: duration,
            rounds: rounds,
            enemies: this.scene.enemies.map(e => ({ name: e.name, stats: e.stats }))
        });
    }

    /**
     * Handle return from defeat
     */
    handleDefeatReturn() {
        // Restore the enemy group that defeated us
        this.scene.combatController.exitCombatArena(true);

        // Clean combat state but DON'T destroy the group
        this.scene.updatePlayerInfo();
        this.scene.defeatedEnemies = [];
        this.scene.enemies = [];
        this.scene.entities = [this.scene.player];
        this.scene.combatController.currentCombatGroup = null;
    }

    /**
     * Handle combat end
     * @param {String} result - 'victory' or 'defeat'
     */
    onCombatEnd(result) {
        this.scene.timeline.hide();

        // Clean up summons
        for (const summon of this.scene.summons) {
            summon.destroy();
        }
        this.scene.summons = [];

        if (result === 'victory') {
            this.showRewardsScreen();
        } else {
            this.showDefeatScreen();
            this.scene.audioManager.playEventTone('defeat');
        }
    }
}
