/**
 * Player.js - Entidad del jugador
 * Hereda de BaseEntity, añade lógica específica: XP, spells, Firebase
 */

import type Phaser from 'phaser';
import type { CharacterData, ClassName } from '../types/index.js';
import { BaseEntity } from './BaseEntity.js';
import { GameState, gameData } from '../core/GameState.js';
import { getSpellsForClass, getSpellById, getNewSpellsAtLevel, getXpForLevel, getLevelFromXp } from '../data/ClassSpells.js';

type LegacyCharacterData = Partial<CharacterData> & {
    race?: ClassName;
    spells?: string[];
    stats?: any;
};

export class Player extends BaseEntity {
    characterId: string | null;
    race: ClassName;
    xp: number;
    spellIds: string[];
    spellPoints: number;
    spellLevels: Record<string, number>;
    kamas: number;
    bonusAttack: number;
    regenTimer: Phaser.Time.TimerEvent | null;

    constructor(scene: Phaser.Scene, isometricMap: any, gridX: number, gridY: number) {
        super(scene, isometricMap, gridX, gridY, {
            name: 'Player',
            isAI: false,
            vit: 50,
            pa: 6,
            pm: 3,
            hp: 50,
            maxHp: 50,
            str: 10,
            int: 15,
            agi: 5,
            cha: 5,
            wis: 10
        });

        // Datos de Firebase
        this.characterId = null;
        this.race = 'Warrior';
        this.xp = 0;
        this.spellIds = [];
        this.spellPoints = 0;
        this.spellLevels = {};
        this.kamas = 0;

        // Bonus de equipamiento
        this.bonusAttack = 0;

        // Initialize stats
        this.stats.characteristicPoints = 0;

        // Crear sprite visual
        this.createSprite();

        // Iniciar regeneración de vida
        this.startRegenTimer();
    }

    /**
     * Crea el sprite visual del jugador (placeholder)
     */
    createSprite(): void {
        super.createSprite();
        this.drawCharacter();
    }

    /**
     * Dibuja el personaje como placeholder
     */
    drawCharacter(): void {
        this.graphics.clear();

        // Sombra debajo
        this.graphics.fillStyle(0x000000, 0.3);
        this.graphics.fillEllipse(0, 4, 24, 8);

        // Cuerpo (elipse azul)
        this.graphics.fillStyle(0x4488ff, 1);
        this.graphics.fillEllipse(0, -12, 20, 28);

        // Cabeza (círculo más claro)
        this.graphics.fillStyle(0x66aaff, 1);
        this.graphics.fillCircle(0, -28, 10);

        // Ojos
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(-3, -30, 2);
        this.graphics.fillCircle(3, -30, 2);

        // Borde para mejor visibilidad
        this.graphics.lineStyle(2, 0x2266cc, 1);
        this.graphics.strokeEllipse(0, -12, 20, 28);
        this.graphics.strokeCircle(0, -28, 10);
    }

    /**
     * Override moveTo para consumir PM en combate
     */
    async moveTo(path: { x: number; y: number }[]): Promise<void> {
        const inCombat = gameData.currentState === GameState.COMBAT;
        await super.moveTo(path, inCombat);

        // Evento específico para UI del jugador
        if (inCombat) {
            this.scene.events.emit('player-pm-changed', this.stats.currentPM);
        }
    }

    /**
     * Override usePA para emitir evento específico
     */
    usePA(cost: number): boolean {
        const result = super.usePA(cost);
        if (result) {
            this.scene.events.emit('player-pa-changed', this.stats.currentPA);
        }
        return result;
    }

    /**
     * Override takeDamage para evento específico
     */
    takeDamage(damage: number, element: string = 'neutral'): boolean {
        const died = super.takeDamage(damage, element);

        // Emitir evento para AudioManager (sonido)
        this.scene.events.emit('player-damaged');

        // Reproducir animación
        this.playDamageAnimation();

        this.scene.events.emit('player-hp-changed', this.stats.hp, this.stats.maxHp);
        return died;
    }

    /**
     * Reproduce la animación de daño visual
     */
    playDamageAnimation(): void {
        if (!this.scene) return;

        const { x: isoX, y: isoY } = this.map.cartesianToIsometric(this.gridX, this.gridY);

        // Crear sprite temporal para la animación
        const ouchSprite = this.scene.add.sprite(isoX, isoY, 'player_ouch_1');

        // Asegurar que se vea sobre el jugador
        if (this.graphics) {
            ouchSprite.setDepth(this.graphics.depth + 2);
        } else {
            ouchSprite.setDepth(isoY + 2);
        }

        // Reproducir animación
        ouchSprite.play('player_ouch');

        // Limpiar al terminar
        ouchSprite.once('animationcomplete', () => {
            ouchSprite.destroy();
        });
    }

    /**
     * Override heal para evento específico
     */
    heal(amount: number): void {
        super.heal(amount);
        this.scene.events.emit('player-hp-changed', this.stats.hp, this.stats.maxHp);
    }

    // ==================== FIREBASE ====================

    /**
     * Carga datos del personaje desde Firebase
     */
    loadFromFirebase(charData: LegacyCharacterData): void {
        if (!charData) return;

        this.characterId = charData.id;
        this.name = charData.name || 'Player';
        this.race = charData.race || 'Warrior';
        this.xp = charData.xp || 0;
        this.spellIds = charData.spells || [];
        this.spellPoints = charData.spellPoints || 0;
        this.spellLevels = charData.spellLevels || {};

        this.stats.level = charData.level || 1;

        if (charData.stats) {
            this.stats.vit = charData.stats.vit || 50;
            this.stats.pa = charData.stats.pa || 6;
            this.stats.pm = charData.stats.pm || 3;
            // Support both naming conventions (consistent new vs legacy/createCharacter)
            this.stats.characteristicPoints = charData.stats.characteristicPoints ?? charData.stats.availablePoints ?? 0;

            if (charData.stats.characteristics) {
                this.stats.characteristics = { ...charData.stats.characteristics };
            }
        } else {
            this.stats.characteristicPoints = 0;
        }

        // Calcular HP basado en vitalidad
        this.stats.maxHp = this.stats.vit + (this.stats.level - 1) * 5;
        this.stats.hp = this.stats.maxHp;
        this.stats.currentPA = this.stats.pa;
        this.stats.currentPM = this.stats.pm;

        for (const spellId of this.spellIds) {
            if (!this.spellLevels[spellId]) {
                this.spellLevels[spellId] = 1;
            }
        }

        console.log(`[Player] Loaded from Firebase: ${this.name} (${this.race}) Lvl ${this.stats.level}`);
    }

    /**
     * Obtiene los datos para guardar en Firebase
     */
    getDataForSave(): {
        level: number;
        xp: number;
        spells: string[];
        spellPoints: number;
        spellLevels: Record<string, number>;
        stats: {
            vit: number;
            pa: number;
            pm: number;
            characteristicPoints?: number;
            characteristics: any;
        };
    } {
        return {
            level: this.stats.level,
            xp: this.xp,
            spells: this.spellIds,
            spellPoints: this.spellPoints || 0,
            spellLevels: this.spellLevels || {},
            stats: {
                vit: this.stats.vit,
                pa: this.stats.pa,
                pm: this.stats.pm,
                characteristicPoints: this.stats.characteristicPoints,
                characteristics: { ...this.stats.characteristics }
            }
        };
    }

    // ==================== EXPERIENCIA ====================

    /**
     * Gana experiencia y verifica subida de nivel
     */
    gainExperience(amount: number): {
        xpGained: number;
        leveledUp: boolean;
        newSpells: any[];
        newLevel: number;
    } {
        // Bonus de sabiduría
        const wisBonus = 1 + (this.stats.characteristics.wis / 100);
        const actualXp = Math.floor(amount * wisBonus);

        const oldLevel = this.stats.level;
        this.xp += actualXp;

        // Calcular nuevo nivel
        const newLevel = getLevelFromXp(this.xp);
        const leveledUp = newLevel > oldLevel;
        const newSpells = [];

        if (leveledUp) {
            this.stats.level = newLevel;

            // Obtener nuevos hechizos desbloqueados
            for (let lvl = oldLevel + 1; lvl <= newLevel; lvl++) {
                const spells = getNewSpellsAtLevel(this.race, lvl);
                for (const spell of spells) {
                    if (!this.spellIds.includes(spell.id)) {
                        this.spellIds.push(spell.id);
                        if (!this.spellLevels[spell.id]) {
                            this.spellLevels[spell.id] = 1;
                        }
                        newSpells.push(spell);
                    }
                }
            }

            // Aumentar stats por nivel
            const levelsGained = newLevel - oldLevel;
            this.stats.characteristicPoints = (this.stats.characteristicPoints || 0) + (levelsGained * 5);
            this.spellPoints = (this.spellPoints || 0) + levelsGained;

            this.stats.maxHp = this.stats.vit + (this.stats.level - 1) * 5;
            this.stats.hp = this.stats.maxHp;

            // Actualizar UI y barra de vida por curación completa
            this.updateHealthBar();
            this.scene.events.emit('player-hp-changed', this.stats.hp, this.stats.maxHp);
            this.scene.events.emit('update-player-hp');
            this.scene.events.emit('spell-points-changed', { spellPoints: this.spellPoints });


            console.log(`[Player] LEVEL UP! ${oldLevel} -> ${newLevel}`);
            if (newSpells.length > 0) {
                console.log(`[Player] New spells unlocked:`, newSpells.map(s => s.name));
            }
        }

        console.log(`[Player] Gained ${actualXp} XP (${amount} base + ${Math.floor(wisBonus * 100 - 100)}% wisdom bonus)`);

        // Emitir evento
        this.scene.events.emit('player-xp-changed', {
            xp: this.xp,
            level: this.stats.level,
            leveledUp,
            newSpells,
            xpGained: actualXp
        });

        return { xpGained: actualXp, leveledUp, newSpells, newLevel: this.stats.level };
    }

    // ==================== SPELLS ====================

    /**
     * Obtiene los hechizos disponibles del jugador
     */
    getSpells(): any[] {
        return this.spellIds.map(id => getSpellById(id)).filter(s => s !== null);
    }

    /**
     * Obtiene la XP necesaria para el siguiente nivel
     */
    getXpToNextLevel(): number {
        return getXpForLevel(this.stats.level + 1);
    }

    /**
     * Obtiene la XP actual en el nivel actual
     */
    getXpProgress(): { current: number; needed: number; percentage: number } {
        let xpAtCurrentLevel = 0;
        for (let i = 1; i <= this.stats.level; i++) {
            xpAtCurrentLevel += getXpForLevel(i);
        }

        const xpInCurrentLevel = this.xp - xpAtCurrentLevel + getXpForLevel(this.stats.level);
        const xpNeeded = getXpForLevel(this.stats.level + 1);

        return {
            current: xpInCurrentLevel,
            needed: xpNeeded,
            percentage: Math.floor((xpInCurrentLevel / xpNeeded) * 100)
        };
    }

    // ==================== REGENERACIÓN ====================

    /**
     * Inicia el timer de regeneración de vida
     */
    startRegenTimer(): void {
        if (this.regenTimer) this.regenTimer.remove();

        this.regenTimer = this.scene.time.addEvent({
            delay: 1000,
            callback: this.regenerateHealth,
            callbackScope: this,
            loop: true
        });
    }

    /**
     * Regenera 1 HP por segundo si no está en combate
     */
    regenerateHealth(): void {
        // Verificar validez
        if (!this.scene || !this.scene.sys || !this.scene.sys.settings.active) return;

        // Solo regenerar en exploración y si no está full vida
        if (gameData.currentState !== GameState.EXPLORATION) return;
        if (this.stats.hp >= this.stats.maxHp) return;

        // Curar 1 HP (silencioso, sin tween ni log excesivo)
        this.stats.hp++;
        if (this.stats.hp > this.stats.maxHp) this.stats.hp = this.stats.maxHp;

        // Actualizar barra visual
        this.updateHealthBar();

        // Emitir eventos para UI
        this.scene.events.emit('entity-hp-changed', this, this.stats.hp, this.stats.maxHp);
        this.scene.events.emit('player-hp-changed', this.stats.hp, this.stats.maxHp);
        this.scene.events.emit('update-player-hp'); // Legacy para GameHUD
    }

    /**
     * Limpieza
     */
    destroy(): void {
        if (this.regenTimer) {
            this.regenTimer.remove();
            this.regenTimer = null;
        }
        super.destroy();
    }
}
