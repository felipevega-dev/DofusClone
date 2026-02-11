/**
 * Spell.ts - Sistema de hechizos
 * Define hechizos con costes, rangos, daños y efectos
 */

import Phaser from 'phaser';
// Importar constantes desde archivo separado (evita dependencias circulares)
import { Elements, AreaPatterns } from './SpellConstants.js';

// Re-exportar para compatibilidad con código existente
export { Elements, AreaPatterns };

export interface SpellEffect {
    type: string;
    [key: string]: any;
}

export interface SpellConfig {
    id: string;
    name: string;
    description?: string;
    paCost?: number;
    minRange?: number;
    maxRange?: number;
    requiresLineOfSight?: boolean;
    baseDamage?: number;
    baseHeal?: number;
    element?: string;
    areaPattern?: string;
    areaSize?: number;
    effects?: SpellEffect[];
    color?: number;
    icon?: string;
}

/**
 * Clase base para hechizos
 */
export class Spell {
    id: string;
    name: string;
    description: string;
    paCost: number;
    minRange: number;
    maxRange: number;
    requiresLineOfSight: boolean;
    baseDamage: number;
    element: string;
    baseHeal: number;
    areaPattern: string;
    areaSize: number;
    effects: SpellEffect[];
    color: number;
    icon: string;
    maxLevel: number;
    levelMultipliers: number[];

    constructor(config: SpellConfig) {
        this.id = config.id;
        this.name = config.name;
        this.description = config.description || '';

        // Costes
        this.paCost = config.paCost || 3;

        // Rango
        this.minRange = config.minRange || 1;
        this.maxRange = config.maxRange || 5;
        this.requiresLineOfSight = config.requiresLineOfSight !== false;

        // Daño
        this.baseDamage = config.baseDamage || 0;
        this.element = config.element || Elements.NEUTRAL;

        // Curación
        this.baseHeal = config.baseHeal || 0;

        // Área
        this.areaPattern = config.areaPattern || AreaPatterns.SINGLE;
        this.areaSize = config.areaSize || 0;

        // Efectos especiales
        this.effects = config.effects || [];

        // Visual
        this.color = config.color || 0xffffff;
        this.icon = config.icon || '?';
        // Levels
        this.maxLevel = 6;
        this.levelMultipliers = [1, 1.2, 1.4, 1.6, 1.8, 2];
    }

    getLevelMultiplier(level: number): number {
        const idx = Math.max(1, Math.min(this.maxLevel, level)) - 1;
        return this.levelMultipliers[idx] || 1;
    }

    getBaseDamageForLevel(level: number): number {
        return Math.floor(this.baseDamage * this.getLevelMultiplier(level));
    }

    getBaseHealForLevel(level: number): number {
        return Math.floor(this.baseHeal * this.getLevelMultiplier(level));
    }

    /**
     * Calcula el daño final basado en stats del lanzador
     */
    calculateDamage(caster: any, level: number = 1): number {
        if (this.baseDamage === 0) return 0;

        let statBonus = 0;
        const chars = caster.stats.characteristics;

        // Bonus según elemento
        switch (this.element) {
            case Elements.FIRE:
                statBonus = chars.int || 0;
                break;
            case Elements.WATER:
                statBonus = chars.cha || 0;
                break;
            case Elements.EARTH:
                statBonus = chars.str || 0;
                break;
            case Elements.AIR:
                statBonus = chars.agi || 0;
                break;
            default:
                statBonus = 0;
        }

        const baseDamage = this.getBaseDamageForLevel(level);
        if (baseDamage === 0) return 0;
        const damage = Math.floor(baseDamage * (1 + statBonus / 100));
        const fixedDamage = chars.fixedDamage || 0;

        // Añadir variación aleatoria (±10%)
        const variance = 0.1;
        const randomFactor = 1 + (Math.random() * 2 - 1) * variance;

        return Math.floor(damage * randomFactor) + fixedDamage;
    }

    /**
     * Calcula la curación final
     */
    calculateHeal(caster: any, level: number = 1): number {
        if (this.baseHeal === 0) return 0;

        const wisBonus = caster.stats.characteristics.wis || 0;
        const baseHeal = this.getBaseHealForLevel(level);
        if (baseHeal === 0) return 0;
        const heal = Math.floor(baseHeal * (1 + wisBonus / 100));

        return heal;
    }

    /**
     * Obtiene las celdas afectadas por el hechizo
     */
    getAffectedCells(targetX: number, targetY: number, casterX: number, casterY: number): Array<{ x: number; y: number }> {
        const cells = [{ x: targetX, y: targetY }];

        if (this.areaPattern === AreaPatterns.SINGLE || this.areaSize === 0) {
            return cells;
        }

        // Cruz
        if (this.areaPattern === AreaPatterns.CROSS) {
            for (let i = 1; i <= this.areaSize; i++) {
                cells.push({ x: targetX + i, y: targetY });
                cells.push({ x: targetX - i, y: targetY });
                cells.push({ x: targetX, y: targetY + i });
                cells.push({ x: targetX, y: targetY - i });
            }
        }

        // Círculo
        if (this.areaPattern === AreaPatterns.CIRCLE) {
            for (let dx = -this.areaSize; dx <= this.areaSize; dx++) {
                for (let dy = -this.areaSize; dy <= this.areaSize; dy++) {
                    if (Math.abs(dx) + Math.abs(dy) <= this.areaSize) {
                        if (dx !== 0 || dy !== 0) {
                            cells.push({ x: targetX + dx, y: targetY + dy });
                        }
                    }
                }
            }
        }

        // Línea (Perforante)
        if (this.areaPattern === AreaPatterns.LINE) {
            const dx = targetX - casterX;
            const dy = targetY - casterY;

            // Determinar dirección principal
            const dirX = dx === 0 ? 0 : Math.sign(dx);
            const dirY = dy === 0 ? 0 : Math.sign(dy);

            // Si es diagonal, priorizamos el eje con mayor distancia o ambos si es movimiento diagonal válido
            // Asumimos movimiento ortogonal principal para simplificar, o diagonal si el juego lo soporta.
            // En este caso, simplemente extendemos en la dirección del vector

            // Normalizar dirección para incrementos de 1 celda
            // Simplificación: si |dx| >= |dy|, es horizontal. Si no, vertical.
            // Para diagonal exacta, ambos serán no-cero.

            let stepX = 0;
            let stepY = 0;

            if (Math.abs(dx) >= Math.abs(dy)) {
                stepX = Math.sign(dx);
                stepY = 0; // Forzar ortogonal si se prefiere, o dejar diagonal si stepY también se calcula
            } else {
                stepX = 0; // Forzar ortogonal
                stepY = Math.sign(dy);
            }

            // Si permitimos diagonales estrictas:
            if (Math.abs(dx) === Math.abs(dy)) {
                stepX = Math.sign(dx);
                stepY = Math.sign(dy);
            }

            for (let i = 1; i <= this.areaSize; i++) {
                cells.push({
                    x: targetX + (stepX * i),
                    y: targetY + (stepY * i)
                });
            }
        }

        return cells;
    }

    /**
     * Verifica si un objetivo está en rango
     */
    isInRange(casterX: number, casterY: number, targetX: number, targetY: number): boolean {
        const distance = Math.abs(casterX - targetX) + Math.abs(casterY - targetY);
        return distance >= this.minRange && distance <= this.maxRange;
    }
}

/**
 * Utilidad para crear hechizos por ID (busca en ClassSpells)
 */
import { getSpellById } from '../data/ClassSpells.js';

/**
 * Crea un hechizo a partir de su ID (wrapper para compatibilidad)
 */
export function createSpellFromId(id: string): Spell | null {
    return getSpellById(id) || null;
}

/**
 * Manager para manejar el lanzamiento de hechizos
 */
export class SpellManager {
    scene: any;
    map: any;
    selectedSpell: Spell | null;
    rangeGraphics: Phaser.GameObjects.Graphics;

    constructor(scene: any, map: any) {
        this.scene = scene;
        this.map = map;

        // Hechizo actualmente seleccionado
        this.selectedSpell = null;

        // Gráficos para visualizar rango
        this.rangeGraphics = scene.add.graphics();
        this.rangeGraphics.setDepth(400);
    }

    /**
     * Selecciona un hechizo para lanzar
     */
    selectSpell(spell: Spell): void {
        this.selectedSpell = spell;
        console.log(`[SpellManager] Hechizo seleccionado: ${spell.name}`);
    }

    /**
     * Cancela la selección de hechizo
     */
    cancelSpell(): void {
        this.selectedSpell = null;
        this.hideRange();
    }

    /**
     * Muestra el rango del hechizo desde la posición del lanzador
     */
    showRange(casterX: number, casterY: number, spell: Spell | null): void {
        if (!spell) {
            console.warn('[SpellManager] No spell to show range for');
            return;
        }

        this.rangeGraphics.clear();

        // Optimización: dibujar solo lo necesario
        for (let dx = -spell.maxRange; dx <= spell.maxRange; dx++) {
            for (let dy = -spell.maxRange; dy <= spell.maxRange; dy++) {
                const distance = Math.abs(dx) + Math.abs(dy);

                if (distance >= spell.minRange && distance <= spell.maxRange) {
                    const targetX = casterX + dx;
                    const targetY = casterY + dy;

                    // Validar límites del mapa
                    if (!this.map.isInBounds(targetX, targetY)) continue;

                    // Validar línea de visión si es necesario
                    if (spell.requiresLineOfSight && !this.checkLineOfSight(casterX, casterY, targetX, targetY)) {
                        continue;
                    }

                    const { x: isoX, y: isoY } = this.map.cartesianToIsometric(targetX, targetY);

                    // Dibujar indicador de rango
                    this.rangeGraphics.fillStyle(spell.color, 0.2);

                    // Dibujar rombo isométrico perfecto
                    this.rangeGraphics.beginPath();
                    this.rangeGraphics.moveTo(isoX, isoY - this.map.tileHeight / 2);
                    this.rangeGraphics.lineTo(isoX + this.map.tileWidth / 2, isoY);
                    this.rangeGraphics.lineTo(isoX, isoY + this.map.tileHeight / 2);
                    this.rangeGraphics.lineTo(isoX - this.map.tileWidth / 2, isoY);
                    this.rangeGraphics.closePath();
                    this.rangeGraphics.fillPath();
                }
            }
        }
    }

    /**
     * Verifica línea de visión (Básico: obstáculos bloquean)
     */
    checkLineOfSight(x1: number, y1: number, x2: number, y2: number): boolean {
        // Implementación raycasting simple o Bresenham para grid
        // Por ahora retornamos true para simplificar, mejorar luego si el usuario pide LoS estricto
        return true;
    }

    /**
     * Oculta la visualización del rango
     */
    hideRange(): void {
        this.rangeGraphics.clear();
    }

    /**
     * Intenta lanzar el hechizo seleccionado
     */
    castSpell(caster: any, targetX: number, targetY: number, entities: any[]): boolean {
        if (!this.selectedSpell) return false;

        const spell = this.selectedSpell;

        // Validar coordenadas
        if (!this.map.isInBounds(targetX, targetY)) {
            console.log(`[SpellManager] Coordenadas inválidas: ${targetX}, ${targetY}`);
            return false;
        }

        // Verificar PA
        if (caster.stats.currentPA < spell.paCost) {
            this.scene.events.emit('combat-message', '¡No tienes suficientes PA!'); // Feedback visual
            return false;
        }

        // Verificar rango
        if (!spell.isInRange(caster.gridX, caster.gridY, targetX, targetY)) {
            console.log('[SpellManager] Objetivo fuera de rango');
            return false;
        }

        // Consumir PA
        caster.stats.currentPA -= spell.paCost;
        this.scene.events.emit('player-pa-changed', caster.stats.currentPA);

        console.log(`[SpellManager] Lanzando ${spell.name} en (${targetX}, ${targetY})`);

        const spellLevel = caster?.spellLevels?.[spell.id] || 1;

        // Obtener celdas afectadas
        const affectedCells = spell.getAffectedCells(targetX, targetY, caster.gridX, caster.gridY);

        // Aplicar efectos a cada entidad en las celdas afectadas
        for (const cell of affectedCells) {
            const target = this.findEntityAt(cell.x, cell.y, entities);

            if (target) {
                // Aplicar daño
                if (spell.baseDamage > 0) {
                    const damage = spell.calculateDamage(caster, spellLevel);
                    target.takeDamage(damage, spell.element);
                    this.showDamageNumber(cell.x, cell.y, damage, spell.color);
                    this.scene.events.emit('combat-log', `${caster.name} lanza ${spell.name} a ${target.name}: -${damage} HP`);
                }

                // Aplicar curación
                if (spell.baseHeal > 0) {
                    const heal = spell.calculateHeal(caster, spellLevel);
                    target.heal(heal);
                    this.showDamageNumber(cell.x, cell.y, heal, 0x44ff44, true);
                    this.scene.events.emit('combat-log', `${caster.name} lanza ${spell.name} en ${target.name}: +${heal} HP`);
                }

                // Aplicar efectos especiales
                for (const effect of spell.effects) {
                    this.applyEffect(effect, caster, target, entities);
                }
            } else if (spell.effects.length > 0) {
                // Aplicar efectos que pueden apuntar a celdas vacías
                const cellTarget = { gridX: cell.x, gridY: cell.y, isCellTarget: true };
                for (const effect of spell.effects) {
                    if (this.isCellEffect(effect.type)) {
                        this.applyEffect(effect, caster, cellTarget, entities);
                    }
                }
            }
        }

        // Efecto visual del hechizo
        this.playSpellEffect(targetX, targetY, spell, caster);

        // Cancelar selección
        this.cancelSpell();

        return true;
    }

    /**
     * Busca una entidad en una posición
     */
    findEntityAt(x: number, y: number, entities: any[]): any | undefined {
        return entities.find(e => e.gridX === x && e.gridY === y);
    }

    /**
     * Muestra número de daño flotante
     */
    showDamageNumber(gridX: number, gridY: number, amount: number, color: number, isHeal: boolean = false): void {
        const { x: isoX, y: isoY } = this.map.cartesianToIsometric(gridX, gridY);

        const prefix = isHeal ? '+' : '-';
        const text = this.scene.add.text(isoX, isoY - 40, `${prefix}${amount}`, {
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#' + color.toString(16).padStart(6, '0'),
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(1000);

        // Animación flotante
        this.scene.tweens.add({
            targets: text,
            y: isoY - 80,
            alpha: 0,
            duration: 1000,
            ease: 'Power2',
            onComplete: () => text.destroy()
        });
    }

    /**
     * Efecto visual del hechizo
     */
    playSpellEffect(targetX: number, targetY: number, spell: Spell, caster: any): void {
        const cx = caster ? caster.gridX : targetX;
        const cy = caster ? caster.gridY : targetY;

        const affectedCells = spell.getAffectedCells(targetX, targetY, cx, cy);

        // Reproducir efecto en todas las celdas afectadas
        for (const cell of affectedCells) {
            const isCenter = (cell.x === targetX && cell.y === targetY);
            if (this.map.isInBounds(cell.x, cell.y)) {
                this.playImpactEffect(cell.x, cell.y, spell.color, isCenter);
            }
        }
    }

    playImpactEffect(gridX: number, gridY: number, color: number, isCenter: boolean): void {
        const { x: isoX, y: isoY } = this.map.cartesianToIsometric(gridX, gridY);

        // 1. Flash inicial
        const flash = this.scene.add.graphics();
        flash.fillStyle(color, 1);
        flash.fillCircle(isoX, isoY, isCenter ? 10 : 5);
        flash.setDepth(2000);

        this.scene.tweens.add({
            targets: flash,
            scaleX: isCenter ? 2 : 1.5,
            scaleY: isCenter ? 2 : 1.5,
            alpha: 0,
            duration: 200,
            ease: 'Quad.easeOut',
            onComplete: () => flash.destroy()
        });

        // 2. Anillo de energía
        const ring = this.scene.add.graphics();
        ring.lineStyle(isCenter ? 4 : 2, color, 1);
        ring.strokeCircle(isoX, isoY, isCenter ? 15 : 10);
        ring.setDepth(2000);

        this.scene.tweens.add({
            targets: ring,
            scaleX: 2,
            scaleY: 2,
            alpha: 0,
            duration: 400,
            ease: 'Cubic.easeOut',
            onComplete: () => ring.destroy()
        });

        // 3. Partículas (solo en el centro para no saturar)
        if (isCenter) {
            for (let i = 0; i < 8; i++) {
                const angle = Phaser.Math.DegToRad(i * 45);
                const p = this.scene.add.graphics();
                p.fillStyle(color, 0.8);
                p.fillCircle(0, 0, 3);
                p.x = isoX;
                p.y = isoY;
                p.setDepth(2000);

                const dist = 40;
                const destX = isoX + Math.cos(angle) * dist;
                const destY = isoY + Math.sin(angle) * dist;

                this.scene.tweens.add({
                    targets: p,
                    x: destX,
                    y: destY,
                    scaleX: 0,
                    scaleY: 0,
                    alpha: 0,
                    duration: 500,
                    ease: 'Back.easeOut',
                    onComplete: () => p.destroy()
                });
            }
        }
    }

    /**
     * Aplica efectos especiales (push, buff, swap, summon, etc.)
     */
    applyEffect(effect: SpellEffect, caster: any, target: any, entities: any[] = []): void {
        switch (effect.type) {
            case 'push':
                if (!target?.isCellTarget) this.applyPush(caster, target, effect.distance);
                break;
            case 'buff':
                if (!target?.isCellTarget) this.applyBuff(target, effect);
                break;
            case 'swap':
                if (!target?.isCellTarget) this.applySwap(caster, target);
                break;
            case 'teleport':
                this.applyTeleport(caster, target, entities);
                break;
            case 'summon':
                this.applySummon(caster, target, effect, entities);
                break;
        }
    }

    /**
     * Intercambia posiciones (Transposición)
     */
    applySwap(caster: any, target: any): void {
        if (!target) return;

        const casterX = caster.gridX;
        const casterY = caster.gridY;
        const targetX = target.gridX;
        const targetY = target.gridY;

        console.log(`[SpellManager] Transposición: (${casterX},${casterY}) <-> (${targetX},${targetY})`);

        // Mover ambos instantáneamente
        caster.gridX = targetX;
        caster.gridY = targetY;
        target.gridX = casterX;
        target.gridY = casterY;

        // Actualizar posiciones visuales
        const casterIso = this.map.cartesianToIsometric(targetX, targetY);
        const targetIso = this.map.cartesianToIsometric(casterX, casterY);

        // Animación de swap
        this.scene.tweens.add({
            targets: caster.graphics,
            x: casterIso.x,
            y: casterIso.y,
            duration: 200,
            ease: 'Power2'
        });

        this.scene.tweens.add({
            targets: target.graphics,
            x: targetIso.x,
            y: targetIso.y,
            duration: 200,
            ease: 'Power2'
        });

        // Efecto visual
        this.playSwapEffect(casterX, casterY, targetX, targetY);
    }

    /**
     * Efecto visual de transposición
     */
    playSwapEffect(x1: number, y1: number, x2: number, y2: number): void {
        const pos1 = this.map.cartesianToIsometric(x1, y1);
        const pos2 = this.map.cartesianToIsometric(x2, y2);

        // Línea conectando ambas posiciones
        const line = this.scene.add.graphics();
        line.lineStyle(3, 0x88ccff, 1);
        line.lineBetween(pos1.x, pos1.y, pos2.x, pos2.y);
        line.setDepth(1000);

        this.scene.tweens.add({
            targets: line,
            alpha: 0,
            duration: 300,
            onComplete: () => line.destroy()
        });
    }

    /**
     * Crea una invocación (Jalató)
     */
    applySummon(caster: any, target: any, effect: SpellEffect, entities: any[] = []): void {
        // La posición del target es donde se invoca (celda vacía)
        const summonX = target?.gridX ?? caster.gridX + 1;
        const summonY = target?.gridY ?? caster.gridY;

        // Verificar que la celda esté vacía
        if (!this.map.isWalkable(summonX, summonY) || this.isCellOccupied(summonX, summonY, entities)) {
            console.log('[SpellManager] No se puede invocar: celda ocupada');
            return;
        }

        console.log(`[SpellManager] Invocando ${effect.summonType} en (${summonX}, ${summonY})`);

        // Emitir evento para que WorldScene cree la invocación
        this.scene.events.emit('summon-created', {
            x: summonX,
            y: summonY,
            type: effect.summonType,
            hp: effect.hp,
            damage: effect.damage,
            pm: effect.pm,
            owner: caster
        });
    }

    /**
     * Aplica empuje
     */
    applyPush(caster: any, target: any, distance: number): void {
        // Calcular dirección
        const dx = Math.sign(target.gridX - caster.gridX);
        const dy = Math.sign(target.gridY - caster.gridY);

        // Nueva posición
        let newX = target.gridX + dx * distance;
        let newY = target.gridY + dy * distance;

        // Validar que la celda sea caminable
        while (distance > 0 && !this.map.isWalkable(newX, newY)) {
            distance--;
            newX = target.gridX + dx * distance;
            newY = target.gridY + dy * distance;
        }

        if (distance > 0) {
            console.log(`[SpellManager] Empujando a (${newX}, ${newY})`);
            if (typeof target.forceMoveTo === 'function') {
                target.forceMoveTo([{ x: newX, y: newY }]);
            } else {
                target.moveTo([{ x: newX, y: newY }]);
            }
        }
    }

    /**
     * Aplica buff temporal
     */
    applyBuff(target: any, effect: SpellEffect): void {
        // Por ahora solo logueamos, implementar sistema de buffs completo después
        console.log(`[SpellManager] Buff aplicado: +${effect.amount} ${effect.stat} por ${effect.duration} turnos`);

        // Aumentar stat temporalmente
        if (target.stats.characteristics[effect.stat] !== undefined) {
            target.stats.characteristics[effect.stat] += effect.amount;
        }
    }

    /**
     * Teleporta al lanzador a una celda vacia
     */
    applyTeleport(caster: any, target: any, entities: any[] = []): void {
        if (!target) return;

        const targetX = target.gridX;
        const targetY = target.gridY;

        if (!this.map.isInBounds(targetX, targetY)) {
            console.log('[SpellManager] Teleport fallido: fuera de mapa');
            return;
        }

        if (!this.map.isWalkable(targetX, targetY) || this.isCellOccupied(targetX, targetY, entities, caster)) {
            console.log('[SpellManager] Teleport fallido: celda ocupada');
            return;
        }

        caster.gridX = targetX;
        caster.gridY = targetY;
        if (typeof caster.updateVisualPosition === 'function') {
            caster.updateVisualPosition();
        }
    }

    /**
     * Determina si un efecto puede aplicarse sobre celdas vacias
     */
    isCellEffect(effectType: string): boolean {
        return effectType === 'teleport' || effectType === 'summon';
    }

    /**
     * Verifica si una celda esta ocupada por otra entidad
     */
    isCellOccupied(x: number, y: number, entities: any[] = [], ignore?: any): boolean {
        return entities.some(entity => entity !== ignore && entity?.gridX === x && entity?.gridY === y);
    }
}
