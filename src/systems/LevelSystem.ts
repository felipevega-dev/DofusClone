/**
 * LevelSystem.js - Sistema de XP y niveles
 * Maneja la experiencia, subida de nivel y puntos de características
 */

import type Phaser from 'phaser';
import type { CombatRewards, ItemConfig } from '../types/index.js';
import { ITEM_DATABASE } from '../core/ItemDatabase.js';

export class LevelSystem {
    scene: Phaser.Scene;
    xpTable: number[];

    constructor(scene: Phaser.Scene) {
        this.scene = scene;

        // Tabla de XP necesaria por nivel (estilo Dofus exponencial)
        this.xpTable = this.generateXPTable(200);
    }

    /**
     * Genera la tabla de XP por nivel
     * Fórmula similar a Dofus: XP = nivel^2 * 100
     */
    generateXPTable(maxLevel: number): number[] {
        const table = [0]; // Nivel 0 no existe, pero índice 0
        for (let level = 1; level <= maxLevel; level++) {
            table[level] = Math.floor(level * level * 100);
        }
        return table;
    }

    /**
     * Obtiene el XP necesario para el siguiente nivel
     */
    getXPForNextLevel(currentLevel: number): number {
        if (currentLevel >= this.xpTable.length - 1) return Infinity;
        return this.xpTable[currentLevel + 1];
    }

    /**
     * Calcula el XP ganado por matar a un enemigo
     * Basado en el nivel del enemigo
     */
    calculateXPReward(enemyLevel: number, playerLevel: number): number {
        const baseXP = enemyLevel * 50;

        // Bonus/penalización por diferencia de nivel
        const levelDiff = enemyLevel - playerLevel;
        let multiplier = 1;

        if (levelDiff > 0) {
            // Enemigo más fuerte = más XP
            multiplier = 1 + (levelDiff * 0.2);
        } else if (levelDiff < 0) {
            // Enemigo más débil = menos XP
            multiplier = Math.max(0.1, 1 + (levelDiff * 0.1));
        }

        return Math.floor(baseXP * multiplier);
    }

    /**
     * Añade XP al jugador y verifica level up
     */
    addXP(player: any, amount: number): number {
        const oldLevel = player.stats.level;
        player.xp = (player.xp || 0) + amount;

        console.log(`[LevelSystem] +${amount} XP (Total: ${player.xp})`);

        // Verificar level ups
        let levelsGained = 0;
        while (player.xp >= this.getXPForNextLevel(player.stats.level)) {
            player.stats.level++;
            levelsGained++;

            // Puntos de características por nivel (5 puntos como en Dofus)
            player.stats.characteristicPoints = (player.stats.characteristicPoints || 0) + 5;

            player.spellPoints = (player.spellPoints || 0) + 1;

            // Aumentar stats base
            player.stats.maxHp += 5;
            player.stats.hp = player.stats.maxHp; // Full heal on level up

            console.log(`[LevelSystem] ¡LEVEL UP! Nivel ${player.stats.level}`);
        }

        if (levelsGained > 0) {
            this.showLevelUpEffect(player);
            this.scene.events.emit('player-level-up', {
                newLevel: player.stats.level,
                levelsGained,
                characteristicPoints: player.stats.characteristicPoints,
                spellPoints: player.spellPoints
            });
            this.scene.events.emit('spell-points-changed', { spellPoints: player.spellPoints });
        }

        return levelsGained;
    }

    /**
     * Muestra efecto visual de level up
     */
    showLevelUpEffect(player: any): void {
        const { x: isoX, y: isoY } = player.map.cartesianToIsometric(player.gridX, player.gridY);

        // Texto flotante
        const text = this.scene.add.text(isoX, isoY - 60, '¡LEVEL UP!', {
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffcc00',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(2000);

        // Partículas doradas
        const particles = this.scene.add.graphics();
        particles.setDepth(1999);

        for (let i = 0; i < 20; i++) {
            const angle = (i / 20) * Math.PI * 2;
            const startX = isoX;
            const startY = isoY - 20;

            const particle = this.scene.add.graphics();
            particle.fillStyle(0xffcc00, 1);
            particle.fillCircle(0, 0, 3);
            particle.setPosition(startX, startY);
            particle.setDepth(1999);

            this.scene.tweens.add({
                targets: particle,
                x: startX + Math.cos(angle) * 50,
                y: startY + Math.sin(angle) * 50 - 30,
                alpha: 0,
                duration: 800,
                onComplete: () => particle.destroy()
            });
        }

        // Animación del texto
        this.scene.tweens.add({
            targets: text,
            y: isoY - 100,
            alpha: 0,
            scale: 1.5,
            duration: 1500,
            onComplete: () => text.destroy()
        });
    }

    /**
     * Asigna puntos de característica
     */
    assignCharacteristicPoint(player: any, stat: string): boolean {
        if (!player.stats.characteristicPoints || player.stats.characteristicPoints <= 0) {
            console.log('[LevelSystem] No hay puntos disponibles');
            return false;
        }

        const validStats = ['str', 'int', 'agi', 'cha', 'wis', 'vit'];
        if (!validStats.includes(stat)) {
            console.log('[LevelSystem] Stat inválido');
            return false;
        }

        if (stat === 'vit') {
            // Vitalidad incrementa HP máximo
            player.stats.vit++;
            player.stats.maxHp++;
        } else {
            player.stats.characteristics[stat]++;
        }

        player.stats.characteristicPoints--;

        console.log(`[LevelSystem] +1 ${stat.toUpperCase()}. Puntos restantes: ${player.stats.characteristicPoints}`);

        return true;
    }
}

/**
 * Calcula recompensas al final del combate
 */
export function calculateCombatRewards(player: any, defeatedEnemies: any[], levelSystem: LevelSystem): CombatRewards {
    let totalXP = 0;
    let totalKamas = 0;
    const drops = [];

    // Validar entradas
    if (!player || !defeatedEnemies || !levelSystem) {
        console.warn('[LevelSystem] calculateCombatRewards: Faltan argumentos');
        return { xp: 0, kamas: 0, drops: [], enemiesDefeated: 0 };
    }

    // Calcular duración del combate (simulado si no se pasa)
    // En una implementación real, esto vendría del TurnManager

    for (const enemy of defeatedEnemies) {
        // Asegurar que el enemigo tenga stats
        const enemyLevel = enemy.stats?.level || 1;
        const enemyName = enemy.name || 'Enemigo';

        // XP
        const xp = levelSystem.calculateXPReward(enemyLevel, player.stats.level);
        totalXP += xp;

        // Kamas (moneda) - basado en nivel
        // Random entre Nivel*10 y Nivel*15
        const kamas = Math.floor(enemyLevel * 10 + Math.random() * enemyLevel * 5);
        totalKamas += kamas;

        // Drops
        const enemyDrops = calculateDrops(enemyLevel);
        drops.push(...enemyDrops);
    }

    return {
        xp: totalXP,
        kamas: totalKamas,
        drops: drops,
        enemiesDefeated: defeatedEnemies.length
    };
}

/**
 * Calcula los objetos caídos de un enemigo
 * @param {number} level Nivel del enemigo (influye en la calidad/cantidad)
 */
function calculateDrops(level: number): ItemConfig[] {
    const drops: ItemConfig[] = [];
    const dropRate = 0.5; // Aumentado a 50% para testing y satisfacción del usuario

    if (Math.random() > dropRate) return [];

    // Lista de posibles drops según nivel (simplificado)
    const possibleDrops = [];

    // === CONSUMIBLES (Siempre posible) ===
    if (ITEM_DATABASE.healingPotion) possibleDrops.push({ item: ITEM_DATABASE.healingPotion, weight: 40 });
    if (ITEM_DATABASE.manaPotion) possibleDrops.push({ item: ITEM_DATABASE.manaPotion, weight: 25 });

    // === RECURSOS (Nuevo) ===
    if (ITEM_DATABASE.magicDust) possibleDrops.push({ item: ITEM_DATABASE.magicDust, weight: 30 });
    if (ITEM_DATABASE.woodLog) possibleDrops.push({ item: ITEM_DATABASE.woodLog, weight: 20 });
    if (ITEM_DATABASE.ironOre) possibleDrops.push({ item: ITEM_DATABASE.ironOre, weight: 15 });

    // Drop específico de "Monstruos tipo Jalató" (simulado por nivel bajo/medio)
    if (level >= 3 && ITEM_DATABASE.gobballWool) {
        possibleDrops.push({ item: ITEM_DATABASE.gobballWool, weight: 25 });
    }

    // === EQUIPAMIENTO NIVEL 1-5 (Set Aventurero) ===
    if (level >= 1) {
        if (ITEM_DATABASE.adventurerHat) possibleDrops.push({ item: ITEM_DATABASE.adventurerHat, weight: 10 });
        if (ITEM_DATABASE.adventurerCape) possibleDrops.push({ item: ITEM_DATABASE.adventurerCape, weight: 10 });
        if (ITEM_DATABASE.adventurerBoots) possibleDrops.push({ item: ITEM_DATABASE.adventurerBoots, weight: 10 });
        if (ITEM_DATABASE.smallRing) possibleDrops.push({ item: ITEM_DATABASE.smallRing, weight: 15 });
        if (ITEM_DATABASE.basicSword) possibleDrops.push({ item: ITEM_DATABASE.basicSword, weight: 12 });
    }

    // === EQUIPAMIENTO NIVEL 6-10 (Set Jalató parcial) ===
    if (level >= 6) {
        if (ITEM_DATABASE.gobballHat) possibleDrops.push({ item: ITEM_DATABASE.gobballHat, weight: 5 });
        if (ITEM_DATABASE.gobballCape) possibleDrops.push({ item: ITEM_DATABASE.gobballCape, weight: 5 });
        if (ITEM_DATABASE.gobballAmulet) possibleDrops.push({ item: ITEM_DATABASE.gobballAmulet, weight: 5 });
        if (ITEM_DATABASE.agricultureRing) possibleDrops.push({ item: ITEM_DATABASE.agricultureRing, weight: 8 }); // Si existiera
    }

    // === EQUIPAMIENTO NIVEL 10+ (Avanzado) ===
    if (level >= 10) {
        if (ITEM_DATABASE.fireStaff) possibleDrops.push({ item: ITEM_DATABASE.fireStaff, weight: 4 });
        if (ITEM_DATABASE.chainmail) possibleDrops.push({ item: ITEM_DATABASE.chainmail, weight: 4 });
        if (ITEM_DATABASE.majorHealingPotion) possibleDrops.push({ item: ITEM_DATABASE.majorHealingPotion, weight: 20 });
    }

    // Si no hay drops posibles, retornar vacío
    if (possibleDrops.length === 0) return [];

    // Seleccionar items (ahora puede caer más de 1 cosa a veces)
    const maxDrops = Math.floor(Math.random() * 2) + 1; // 1 o 2 objetos

    for (let i = 0; i < maxDrops; i++) {
        const totalWeight = possibleDrops.reduce((sum, drop) => sum + drop.weight, 0);
        let random = Math.random() * totalWeight;

        for (const drop of possibleDrops) {
            random -= drop.weight;
            if (random <= 0) {
                if (drop.item && drop.item.id) {
                    drops.push(drop.item);
                }
                break;
            }
        }
    }

    return drops;
}
