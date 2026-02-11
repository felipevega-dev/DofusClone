/**
 * EntityManager
 * Manages entity lifecycle: player, enemies, NPCs, and summons
 */
import { Player } from '../entities/Player.js';
import { NPC } from '../entities/NPC.js';
import { Summon } from '../entities/Summon.js';
import { getEnemyConfig } from '../data/EnemyData.js';
import { EnemyGroup } from '../entities/EnemyGroup.js';
import { gameData } from '../core/GameState.js';
import { getInitialSpellIds } from '../data/ClassSpells.js';
import { firebaseService } from '../services/FirebaseService.js';

export class EntityManager {
    scene: any;

    constructor(scene) {
        this.scene = scene;
    }

    private findNearestWalkable(map, position, maxRadius = 5) {
        if (map.isWalkable(position.x, position.y)) return position;

        for (let r = 1; r <= maxRadius; r++) {
            for (let dx = -r; dx <= r; dx++) {
                for (let dy = -r; dy <= r; dy++) {
                    if (Math.abs(dx) + Math.abs(dy) !== r) continue;
                    const x = position.x + dx;
                    const y = position.y + dy;
                    if (map.isWalkable(x, y)) return { x, y };
                }
            }
        }

        return position;
    }

    /**
     * Create player entity
     * @param {Object} position - Starting position {x, y}
     * @returns {Player} Player instance
     */
    createPlayer(position = { x: 6, y: 6 }) {
        if (this.scene.player) {
            this.scene.player.destroy();
            this.scene.player = null;
        }

        const player = new Player(this.scene, this.scene.map, position.x, position.y);
        player.kamas = 100;
        player.stats.characteristicPoints = 5;

        // Load character data from gameData (from CharacterSelectionScene)
        if (gameData.selectedCharacter) {
            player.loadFromFirebase(gameData.selectedCharacter);

            // If no spells, assign initial spells
            if (!player.spellIds || player.spellIds.length === 0) {
                player.spellIds = getInitialSpellIds(player.race);
                player.spellLevels = player.spellLevels || {};
                for (const id of player.spellIds) {
                    if (!player.spellLevels[id]) player.spellLevels[id] = 1;
                }
                console.log(`[EntityManager] Assigned initial spells for ${player.race}:`, player.spellIds);
            }
        }

        return player;
    }

    /**
     * Spawn enemy groups for current zone
     * @param {Object} zone - Zone configuration
     * @param {IsometricMap} map - Current map
     * @returns {Array} Array of EnemyGroup instances
     */
    spawnEnemyGroupsForZone(zone, map) {
        const groups = [];

        const positions = [
            { x: 3, y: 3 }, { x: 8, y: 3 },
            { x: 3, y: 8 }, { x: 8, y: 8 },
            { x: 5, y: 4 }, { x: 7, y: 7 }
        ];

        const shuffled = positions.sort(() => Math.random() - 0.5);
        const count = Math.min(zone.enemyGroupCount, shuffled.length);

        for (let i = 0; i < count; i++) {
            const pos = shuffled[i];
            if (!map.isWalkable(pos.x, pos.y)) continue;

            const enemyType = zone.enemyTypes[Math.floor(Math.random() * zone.enemyTypes.length)];
            const groupSize = Math.floor(Math.random() * 3) + 1;

            const config = getEnemyConfig(enemyType);
            const typeName = config ? config.name : 'Enemigo';

            const group = new EnemyGroup(this.scene, map, pos.x, pos.y, {
                type: enemyType,
                name: `Grupo de ${typeName}s`,
                size: groupSize
            });

            groups.push(group);
        }

        return groups;
    }

    /**
     * Spawn enemy groups around a center point (continuous world)
     */
    spawnEnemyGroupsAround(center, zone, map, radius = 8) {
        const groups = [];
        const count = Math.max(1, zone.enemyGroupCount || 2);
        let attempts = 0;
        const maxAttempts = count * 30;

        while (groups.length < count && attempts < maxAttempts) {
            const dx = Math.floor(Math.random() * (radius * 2 + 1)) - radius;
            const dy = Math.floor(Math.random() * (radius * 2 + 1)) - radius;
            const x = center.x + dx;
            const y = center.y + dy;

            if (!map.isWalkable(x, y)) {
                attempts++;
                continue;
            }

            if (Math.abs(dx) + Math.abs(dy) < 2) {
                attempts++;
                continue;
            }

            const isDuplicate = groups.some(g => g.gridX === x && g.gridY === y);
            if (isDuplicate) {
                attempts++;
                continue;
            }

            const enemyType = zone.enemyTypes[Math.floor(Math.random() * zone.enemyTypes.length)];
            const groupSize = Math.floor(Math.random() * 3) + 1;
            const config = getEnemyConfig(enemyType);
            const typeName = config ? config.name : 'Enemigo';

            const group = new EnemyGroup(this.scene, map, x, y, {
                type: enemyType,
                name: `Grupo de ${typeName}s`,
                size: groupSize
            });

            groups.push(group);
            attempts++;
        }

        return groups;
    }

    /**
     * Spawn NPCs for current zone
     * @param {Number} zoneX - Zone X coordinate
     * @param {Number} zoneY - Zone Y coordinate
     * @param {IsometricMap} map - Current map
     * @returns {Array} Array of NPC instances
     */
    spawnNPCsForZone(zoneX, zoneY, map) {
        const npcs = [];

        // NPC in central zone (1,1)
        if (zoneX === 1 && zoneY === 1) {
            // Merchant
            const merchantPos = this.findNearestWalkable(map, { x: 4, y: 7 });
            const merchant = new NPC(this.scene, map, merchantPos.x, merchantPos.y, {
                id: 'merchant_1',
                name: 'Comerciante Leo',
                type: 'merchant',
                color: 0x886644,
                shopItems: ['healingPotion', 'manaPotion', 'basicSword', 'leatherArmor']
            });
            npcs.push(merchant);

            // Aldeano Sabio (Tutorial/Quest)
            const elderPos = this.findNearestWalkable(map, { x: 8, y: 4 });
            const elder = new NPC(this.scene, map, elderPos.x, elderPos.y, {
                id: 'elder_1',
                name: 'Anciano Sabio',
                type: 'villager',
                startDialogueId: 'intro',
                dialogueTree: {
                    'intro': {
                        text: '¡Saludos, joven aventurero! Veo que tienes el brillo de la determinación en tus ojos. ¿Buscas gloria o riquezas?',
                        responses: [
                            { text: 'Busco proteger a los débiles.', next: 'hero_path' },
                            { text: 'Solo quiero oro.', next: 'mercenary_path' },
                            { text: 'Solo pasaba por aquí.', next: 'casual_path' }
                        ]
                    },
                    'hero_path': {
                        text: '¡Un corazón noble! Es justo lo que necesitamos. Los goblins han estado aterrorizando a los granjeros del norte.',
                        next: 'mission_offer'
                    },
                    'mercenary_path': {
                        text: 'Bueno, el oro es un buen motivador. Pagamos bien por cada cabeza de goblin que nos traigas.',
                        next: 'mission_offer'
                    },
                    'casual_path': {
                        text: 'Ah, entiendo. Pero ten cuidado, los caminos no son seguros ultimamente.',
                        responses: [
                            { text: '¿Qué peligros hay?', next: 'intro_danger' },
                            { text: 'Me sé cuidar solo. Adiós.', next: 'close' }
                        ]
                    },
                    'intro_danger': {
                        text: 'Goblins, bandidos y criaturas peores. Si cambias de opinión, ven a hablar conmigo.',
                        next: 'close'
                    },
                    'mission_offer': {
                        text: '¿Nos ayudarías a limpiar el bosque de estas criaturas? Necesitamos eliminar al menos 5 goblins.',
                        responses: [
                            {
                                text: '¡Cuenta conmigo!',
                                action: () => {
                                    // Asignar misión
                                    const questId = 'kill_goblins_1';
                                    console.log('Misión aceptada:', questId);
                                    // Aquí se conectaría con el sistema de misiones real
                                    elder.interactionIcon && elder.interactionIcon.setText('❓');
                                },
                                next: 'mission_accepted'
                            },
                            { text: 'Ahora no puedo.', next: 'mission_rejected' }
                        ]
                    },
                    'mission_accepted': {
                        text: '¡Excelente! Vuelve cuando hayas terminado. Que la suerte te acompañe.',
                        next: 'close'
                    },
                    'mission_rejected': {
                        text: 'Entiendo. El bosque puede esperar, pero no por mucho tiempo.',
                        next: 'close'
                    }
                }
            });
            npcs.push(elder);
        }

        // Quest NPC in zone (0,1) - EJEMPLO LEGACY (Mantener para compatibilidad o refactorizar luego)
        if (zoneX === 0 && zoneY === 1) {
            const questPos = this.findNearestWalkable(map, { x: 6, y: 5 });
            const questGiver = new NPC(this.scene, map, questPos.x, questPos.y, {
                id: 'quest_goblin_hunter',
                name: 'Cazador Marcus',
                type: 'quest',
                quest: {
                    id: 'kill_goblins',
                    name: 'Caza de Goblins',
                    description: 'Necesito que elimines a los goblins que infestan la zona. ¿Aceptas el desafío?',
                    inProgressText: 'Sigue buscando goblins. ¡Puedes hacerlo!',
                    started: false,
                    completed: false
                }
            });
            npcs.push(questGiver);
        }

        return npcs;
    }

    /**
     * Spawn key NPCs near a center point (continuous world)
     */
    spawnNPCsAround(center, map) {
        const npcs = [];

        const merchantPos = this.findNearestWalkable(map, { x: center.x - 3, y: center.y + 2 });
        const merchant = new NPC(this.scene, map, merchantPos.x, merchantPos.y, {
            id: 'merchant_1',
            name: 'Comerciante Leo',
            type: 'merchant',
            color: 0x886644,
            shopItems: ['healingPotion', 'manaPotion', 'basicSword', 'leatherArmor']
        });
        npcs.push(merchant);

        const elderPos = this.findNearestWalkable(map, { x: center.x + 2, y: center.y - 3 });
        const elder = new NPC(this.scene, map, elderPos.x, elderPos.y, {
            id: 'elder_1',
            name: 'Anciano Sabio',
            type: 'villager',
            startDialogueId: 'intro',
            dialogueTree: {
                'intro': {
                    text: 'Saludos, joven aventurero. Veo que tienes el brillo de la determinacion en tus ojos. Buscas gloria o riquezas?',
                    responses: [
                        { text: 'Busco proteger a los debiles.', next: 'hero_path' },
                        { text: 'Solo quiero oro.', next: 'mercenary_path' },
                        { text: 'Solo pasaba por aqui.', next: 'casual_path' }
                    ]
                },
                'hero_path': {
                    text: 'Un corazon noble. Es justo lo que necesitamos. Los goblins han estado aterrorizando a los granjeros del norte.',
                    next: 'mission_offer'
                },
                'mercenary_path': {
                    text: 'Bueno, el oro es un buen motivador. Pagamos bien por cada cabeza de goblin que nos traigas.',
                    next: 'mission_offer'
                },
                'casual_path': {
                    text: 'Ah, entiendo. Pero ten cuidado, los caminos no son seguros ultimamente.',
                    responses: [
                        { text: 'Que peligros hay?', next: 'intro_danger' },
                        { text: 'Me se cuidar solo. Adios.', next: 'close' }
                    ]
                },
                'intro_danger': {
                    text: 'Goblins, bandidos y criaturas peores. Si cambias de opinion, ven a hablar conmigo.',
                    next: 'close'
                },
                'mission_offer': {
                    text: 'Nos ayudarias a limpiar el bosque de estas criaturas? Necesitamos eliminar al menos 5 goblins.',
                    responses: [
                        {
                            text: 'Cuenta conmigo!',
                            action: () => {
                                const questId = 'kill_goblins_1';
                                console.log('Mision aceptada:', questId);
                                elder.interactionIcon && elder.interactionIcon.setText('?');
                            },
                            next: 'mission_accepted'
                        },
                        { text: 'Ahora no puedo.', next: 'mission_rejected' }
                    ]
                },
                'mission_accepted': {
                    text: 'Excelente! Vuelve cuando hayas terminado. Que la suerte te acompanhe.',
                    next: 'close'
                },
                'mission_rejected': {
                    text: 'Entiendo. El bosque puede esperar, pero no por mucho tiempo.',
                    next: 'close'
                }
            }
        });
        npcs.push(elder);

        return npcs;
    }

    /**
     * Create summon entity
     * @param {Object} data - Summon data {x, y, hp, damage, pm, owner, duration}
     * @returns {Summon} Summon instance
     */
    createSummon(data) {
        const summon = new Summon(this.scene, this.scene.map, data.x, data.y, {
            name: 'Jalató',
            hp: data.hp,
            damage: data.damage,
            pm: data.pm,
            owner: data.owner,
            duration: 3
        });

        return summon;
    }

    /**
     * Handle enemy death
     * @param {Enemy} enemy - Defeated enemy
     */
    handleEnemyDeath(enemy) {
        this.scene.defeatedEnemies.push(enemy);

        const idx = this.scene.enemies.indexOf(enemy);
        if (idx > -1) this.scene.enemies.splice(idx, 1);

        const entityIdx = this.scene.entities.indexOf(enemy);
        if (entityIdx > -1) this.scene.entities.splice(entityIdx, 1);

        this.scene.timeline.removeEntity(enemy);
        this.scene.turnManager.removeEntity(enemy);

        this.scene.audioManager.playEventTone('death');
    }

    /**
     * Remove summon from game
     * @param {Summon} summon - Summon to remove
     */
    removeSummon(summon) {
        const idx = this.scene.summons.indexOf(summon);
        if (idx > -1) this.scene.summons.splice(idx, 1);

        const entityIdx = this.scene.entities.indexOf(summon);
        if (entityIdx > -1) this.scene.entities.splice(entityIdx, 1);

        this.scene.turnManager.removeEntity(summon);
        this.scene.timeline.removeEntity(summon);
    }

    /**
     * Clean up all NPCs
     * @param {Array} npcs - Array of NPCs to destroy
     */
    clearNPCs(npcs) {
        for (const npc of npcs) {
            npc.destroy();
        }
        return [];
    }

    /**
     * Clean up all enemy groups
     * @param {Array} groups - Array of enemy groups to destroy
     */
    clearEnemyGroups(groups) {
        for (const group of groups) {
            group.destroy();
        }
        return [];
    }
}
