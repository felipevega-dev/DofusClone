/**
 * Summon.js - Entidad de invocación aliada
 * Creada por hechizos de invocación, actúa en el turno del invocador
 * Extiende BaseEntity para reutilizar movimiento, HP, renderizado
 */

import type Phaser from 'phaser';
import type { SummonConfig } from '../types/index.js';
import { BaseEntity } from './BaseEntity.js';

export class Summon extends BaseEntity {
    isSummon: boolean;
    isAlly: boolean;
    owner: any;
    turnsRemaining: number;
    summonIndicator: Phaser.GameObjects.Text | null;

    constructor(scene: Phaser.Scene, map: any, gridX: number, gridY: number, config: SummonConfig) {
        super(scene, map, gridX, gridY, {
            name: config.name || 'Jalató',
            isAI: true,
            hp: config.hp || 20,
            maxHp: config.hp || 20,
            pa: 4,
            pm: config.pm || 2,
            str: 0,
            int: 0,
            agi: 5,
            cha: 0,
            wis: 0,
            level: 1
        });

        // Propiedades de invocación
        this.isSummon = true;
        this.isAlly = true;
        this.owner = config.owner;
        this.stats.attackDamage = config.damage || 8;
        this.stats.attackRange = 1;
        this.turnsRemaining = config.duration || 3;

        // Visual extra
        this.summonIndicator = null;

        // Crear visual y barra de vida
        this.createSprite();
        this.createHealthBar(20, 0x88aa44);
    }

    /**
     * Crea la representación visual (override)
     */
    createSprite(): void {
        super.createSprite();

        // Sombra
        this.graphics.fillStyle(0x000000, 0.3);
        this.graphics.fillEllipse(0, 4, 16, 5);

        // Cuerpo (pequeño y verde)
        this.graphics.fillStyle(0x88aa44, 1);
        this.graphics.fillCircle(0, -8, 10);

        // Ojos
        this.graphics.fillStyle(0xffffff, 1);
        this.graphics.fillCircle(-3, -10, 3);
        this.graphics.fillCircle(3, -10, 3);

        // Pupilas
        this.graphics.fillStyle(0x000000, 1);
        this.graphics.fillCircle(-3, -10, 1.5);
        this.graphics.fillCircle(3, -10, 1.5);

        // Patitas
        this.graphics.fillStyle(0x667733, 1);
        this.graphics.fillCircle(-5, 2, 3);
        this.graphics.fillCircle(5, 2, 3);

        // Indicador de invocación
        const { x: isoX, y: isoY } = this.map.cartesianToIsometric(this.gridX, this.gridY);
        this.summonIndicator = this.scene.add.text(isoX, isoY - 25, '🐾', {
            fontSize: '12px'
        }).setOrigin(0.5);

        // Efecto de aparición
        this.graphics.setScale(0);
        this.scene.tweens.add({
            targets: this.graphics,
            scaleX: 1,
            scaleY: 1,
            duration: 300,
            ease: 'Back.out'
        });
    }

    /**
     * Override animateToTile para mover el indicador junto con el sprite
     */
    animateToTile(targetGridX: number, targetGridY: number): Promise<void> {
        return new Promise((resolve) => {
            const { x: targetX, y: targetY } = this.map.cartesianToIsometric(targetGridX, targetGridY);

            this.scene.tweens.add({
                targets: this.graphics,
                x: targetX,
                y: targetY,
                duration: 200,
                ease: 'Linear',
                onUpdate: () => {
                    this.graphics.setDepth(this.graphics.y + 1);
                    if (this.healthBar) {
                        this.healthBar.setPosition(this.graphics.x, this.graphics.y - 40);
                    }
                    if (this.summonIndicator) {
                        this.summonIndicator.setPosition(this.graphics.x, this.graphics.y - 25);
                    }
                },
                onComplete: () => {
                    this.gridX = targetGridX;
                    this.gridY = targetGridY;
                    this.updateDepth();
                    resolve();
                }
            });
        });
    }

    /**
     * Override updateVisualPosition para mover el indicador
     */
    updateVisualPosition(): void {
        super.updateVisualPosition();
        if (this.summonIndicator && this.graphics) {
            this.summonIndicator.setPosition(this.graphics.x, this.graphics.y - 25);
        }
    }

    /**
     * Override resetTurnPoints para manejar duración de invocación
     */
    resetTurnPoints(): void {
        super.resetTurnPoints();
        this.turnsRemaining--;

        if (this.turnsRemaining <= 0) {
            console.log(`[Summon] ${this.name} desaparece`);
            this.scene.events.emit('summon-expired', this);
        }
    }

    /**
     * Override takeDamage para manejar muerte
     */
    takeDamage(damage: number, element: string = 'neutral'): boolean {
        const died = super.takeDamage(damage, element);
        if (died) {
            this.die();
        }
        return died;
    }

    /**
     * Ejecuta el turno de la invocación (IA simple)
     */
    async executeAITurn(enemies: any[], pathfinding: any): Promise<void> {
        if (this.turnsRemaining <= 0) return;

        // Encontrar enemigo más cercano
        let closestEnemy = null;
        let closestDistance = Infinity;

        for (const enemy of enemies) {
            if (!enemy.isAlly && !enemy.isSummon) {
                const dist = Math.abs(enemy.gridX - this.gridX) + Math.abs(enemy.gridY - this.gridY);
                if (dist < closestDistance) {
                    closestDistance = dist;
                    closestEnemy = enemy;
                }
            }
        }

        if (!closestEnemy) return;

        // Si está al alcance, atacar
        if (closestDistance <= this.stats.attackRange && this.stats.currentPA > 0) {
            await this.attack(closestEnemy);
        } else if (this.stats.currentPM > 0) {
            // Moverse hacia el enemigo
            const blocked = (this.scene as any).getOccupiedTiles([this]);
            const targetCandidates = [
                { x: closestEnemy.gridX - 1, y: closestEnemy.gridY },
                { x: closestEnemy.gridX + 1, y: closestEnemy.gridY },
                { x: closestEnemy.gridX, y: closestEnemy.gridY - 1 },
                { x: closestEnemy.gridX, y: closestEnemy.gridY + 1 }
            ].filter(pos => this.map.isWalkable(pos.x, pos.y) && !blocked.has(`${pos.x},${pos.y}`));

            let bestPath: { x: number; y: number }[] | null = null;
            for (const target of targetCandidates) {
                const path = pathfinding.findPath(
                    this.gridX, this.gridY,
                    target.x, target.y,
                    { allowDiagonal: false, blocked }
                );
                if (path && (!bestPath || path.length < bestPath.length)) {
                    bestPath = path;
                }
            }

            if (bestPath && bestPath.length > 0) {
                const steps = Math.min(bestPath.length, this.stats.currentPM);
                const movePath = bestPath.slice(0, steps);
                await this.moveTo(movePath, true);

                // Verificar si ahora puede atacar
                const newDist = Math.abs(closestEnemy.gridX - this.gridX) + Math.abs(closestEnemy.gridY - this.gridY);
                if (newDist <= this.stats.attackRange && this.stats.currentPA > 0) {
                    await this.attack(closestEnemy);
                }
            }
        }
    }

    /**
     * Ataca a un objetivo
     */
    async attack(target: BaseEntity): Promise<void> {
        if (this.stats.currentPA <= 0) return;

        this.stats.currentPA--;
        const damage = this.stats.attackDamage;

        console.log(`[Summon] ${this.name} ataca a ${target.name} por ${damage} daño`);

        target.takeDamage(damage);

        // Animación simple
        this.scene.tweens.add({
            targets: this.graphics,
            scaleX: 1.2,
            scaleY: 1.2,
            duration: 100,
            yoyo: true
        });

        return new Promise(resolve => setTimeout(resolve, 200));
    }

    /**
     * Muerte de la invocación
     */
    die(): void {
        console.log(`[Summon] ${this.name} ha sido destruido`);
        this.scene.events.emit('summon-died', this);

        this.scene.tweens.add({
            targets: [this.graphics, this.summonIndicator],
            alpha: 0,
            scaleX: 0,
            scaleY: 0,
            duration: 300,
            onComplete: () => this.destroy()
        });
    }

    /**
     * Override destroy para limpiar el indicador
     */
    destroy(): void {
        if (this.summonIndicator) {
            this.summonIndicator.destroy();
            this.summonIndicator = null;
        }
        super.destroy();
    }
}
