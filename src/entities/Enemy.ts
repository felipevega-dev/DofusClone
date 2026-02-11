/**
 * Enemy.js - Entidad enemiga con IA básica
 * Hereda de BaseEntity, añade lógica específica: IA, visuales variados
 */

import Phaser from 'phaser';
import { BaseEntity } from './BaseEntity.js';

interface EnemySpawnConfig {
    name?: string;
    stats?: {
        level?: number;
        vit?: number;
        pa?: number;
        pm?: number;
        str?: number;
        int?: number;
        agi?: number;
        cha?: number;
        wis?: number;
    };
    attack?: {
        damage?: number;
        range?: number;
    };
    visual?: {
        model?: string;
        scale?: number;
        weapon?: boolean;
    };
    color?: number;
}

export class Enemy extends BaseEntity {
    visualConfig: { model?: string; scale?: number; weapon?: boolean };
    color: number;
    attackDamage: number;
    attackRange: number;
    isDead: boolean;

    constructor(scene: Phaser.Scene, isometricMap: any, gridX: number, gridY: number, config: EnemySpawnConfig = {}) {
        const stats = config.stats || {};
        const attack = config.attack || {};

        super(scene, isometricMap, gridX, gridY, {
            name: config.name || 'Enemigo',
            isAI: true,
            level: stats.level || 1,
            vit: stats.vit || 30,
            pa: stats.pa || 4,
            pm: stats.pm || 3,
            hp: stats.vit || 30,
            maxHp: stats.vit || 30,
            str: stats.str || 10,
            int: stats.int || 0,
            agi: stats.agi || 5,
            cha: stats.cha || 0,
            wis: stats.wis || 0
        });

        this.isAI = true; // Force AI flag

        // Configuración visual
        this.visualConfig = config.visual || { model: 'humanoid', scale: 1 };
        this.color = config.color || 0xff4444;

        // Combate
        this.attackDamage = attack.damage || 8;
        this.attackRange = attack.range || 1;

        // Estado
        this.isDead = false;

        // Crear sprite y barra de vida
        this.createSprite();
        this.createHealthBar(30, 0x44ff44);
    }

    /**
     * Crea el sprite visual del enemigo
     */
    createSprite(): void {
        super.createSprite();
        this.drawCharacter();

        // Escala
        if (this.visualConfig.scale !== 1) {
            this.graphics.setScale(this.visualConfig.scale);
        }
    }

    /**
     * Dibuja el enemigo según su modelo visual
     */
    drawCharacter(): void {
        this.graphics.clear();
        const model = this.visualConfig.model || 'humanoid';

        switch (model) {
            case 'skeleton':
                this.drawSkeleton();
                break;
            case 'skeleton_archer':
                this.drawSkeleton(true);
                break;
            case 'beast':
                this.drawBeast();
                break;
            case 'slime':
                this.drawSlime();
                break;
            case 'humanoid':
            default:
                this.drawHumanoid();
                break;
        }

        // Sombra común
        this.graphics.fillStyle(0x000000, 0.3);
        this.graphics.fillEllipse(0, 4, 24, 8);
    }

    drawHumanoid(): void {
        const color = this.color;

        // Cuerpo (Torso triangular)
        this.graphics.fillStyle(color, 1);
        this.graphics.fillTriangle(0, -5, -12, -25, 12, -25);
        this.graphics.fillRect(-10, -25, 20, -15);

        // Cabeza
        const headColor = Phaser.Display.Color.GetColor(
            Math.min(255, ((color >> 16) & 0xFF) + 20),
            Math.min(255, ((color >> 8) & 0xFF) + 20),
            Math.min(255, (color & 0xFF) + 20)
        );

        this.graphics.fillStyle(headColor, 1);
        this.graphics.fillTriangle(0, -55, -8, -38, 8, -38);

        // Ojos
        this.graphics.fillStyle(0xffff00, 1);
        this.graphics.fillCircle(-4, -45, 2);
        this.graphics.fillCircle(4, -45, 2);

        // Arma básica
        if (this.visualConfig.weapon) {
            this.graphics.lineStyle(2, 0xaaaaaa, 1);
            this.graphics.beginPath();
            this.graphics.moveTo(12, -25);
            this.graphics.lineTo(20, -15);
            this.graphics.strokePath();
        }
    }

    drawSkeleton(archer: boolean = false): void {
        const boneColor = 0xeeeeee;

        // Costillas
        this.graphics.lineStyle(2, boneColor, 1);
        this.graphics.strokeRect(-8, -35, 16, 20);
        this.graphics.moveTo(0, -35);
        this.graphics.lineTo(0, -15);

        // Pelvis
        this.graphics.strokeTriangle(0, -15, -6, -5, 6, -5);

        // Cráneo
        this.graphics.fillStyle(boneColor, 1);
        this.graphics.fillCircle(0, -45, 8);

        // Ojos oscuros
        this.graphics.fillStyle(0x000000, 1);
        this.graphics.fillCircle(-3, -45, 2);
        this.graphics.fillCircle(3, -45, 2);

        if (archer) {
            // Arco
            this.graphics.lineStyle(2, 0x8b4513, 1);
            this.graphics.beginPath();
            this.graphics.arc(15, -25, 10, Phaser.Math.DegToRad(90), Phaser.Math.DegToRad(270), false);
            this.graphics.strokePath();
            this.graphics.lineStyle(1, 0xffffff, 0.5);
            this.graphics.lineBetween(15, -35, 15, -15);
        }
    }

    drawBeast(): void {
        const color = this.color;

        // Cuerpo horizontal
        this.graphics.fillStyle(color, 1);
        this.graphics.fillRoundedRect(-15, -20, 30, 15, 4);

        // Cabeza
        this.graphics.fillTriangle(-15, -25, -25, -15, -15, -10);

        // Patas
        this.graphics.fillRect(-12, -5, 4, 5);
        this.graphics.fillRect(8, -5, 4, 5);

        // Cola
        this.graphics.lineStyle(3, color, 1);
        this.graphics.lineBetween(15, -15, 25, -20);

        // Ojos
        this.graphics.fillStyle(0xff0000, 1);
        this.graphics.fillCircle(-20, -18, 1.5);
    }

    drawSlime(): void {
        const color = this.color;

        // Base gelatinosa
        this.graphics.fillStyle(color, 0.8);
        this.graphics.fillEllipse(0, -10, 20, 15);

        // Núcleo
        this.graphics.fillStyle(0xffffff, 0.4);
        this.graphics.fillCircle(5, -15, 3);

        // Ojos simples
        this.graphics.fillStyle(0x000000, 0.6);
        this.graphics.fillCircle(-5, -10, 2);
        this.graphics.fillCircle(5, -10, 2);
    }

    /**
     * Override takeDamage to check for death
     */
    takeDamage(damage: number, element: string = 'neutral'): boolean {
        const died = super.takeDamage(damage, element);
        this.scene.events.emit('enemy-hp-changed', this);

        if (died) {
            this.die();
        }
        return died;
    }

    /**
     * Muerte del enemigo
     */
    die(): void {
        console.log(`[Enemy] ${this.name} ha muerto!`);
        this.isDead = true;
        this.scene.events.emit('combat-log', `${this.name} ha sido derrotado`);

        // Animación de muerte
        const targets = [this.graphics];
        if (this.healthBar) targets.push(this.healthBar);

        this.scene.tweens.add({
            targets,
            alpha: 0,
            y: '+=20',
            duration: 500,
            onComplete: () => {
                this.destroy();
            }
        });

        this.scene.events.emit('enemy-died', this);
    }

    /**
     * Override moveTo - enemies always consume PM
     */
    async moveTo(path: { x: number; y: number }[]): Promise<void> {
        if (this.isDead) return;
        await super.moveTo(path, true);
    }

    // ==================== AI ====================

    /**
     * Ejecuta el turno de la IA
     */
    async executeAITurn(player: BaseEntity, pathfinding: any): Promise<void> {
        console.log(`[Enemy AI] ${this.name} ejecutando turno...`);

        await this.delay(500);

        // Calcular distancia al jugador
        const distanceToPlayer = Math.abs(this.gridX - player.gridX) + Math.abs(this.gridY - player.gridY);

        // Si está en rango de ataque, atacar
        if (distanceToPlayer <= this.attackRange && this.stats.currentPA >= 3) {
            await this.attackTarget(player);
        }

        // Si no está en rango, moverse hacia el jugador
        if (distanceToPlayer > this.attackRange && this.stats.currentPM > 0) {
            const blocked = (this.scene as any).getOccupiedTiles([this]);
            const targetCandidates = [
                { x: player.gridX - 1, y: player.gridY },
                { x: player.gridX + 1, y: player.gridY },
                { x: player.gridX, y: player.gridY - 1 },
                { x: player.gridX, y: player.gridY + 1 }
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
                const maxSteps = Math.min(bestPath.length, this.stats.currentPM);
                if (maxSteps > 0) {
                    const trimmedPath = bestPath.slice(0, maxSteps);
                    await this.moveTo(trimmedPath);
                }
            }
        }

        // Intentar atacar de nuevo si ahora está en rango
        const newDistance = Math.abs(this.gridX - player.gridX) + Math.abs(this.gridY - player.gridY);
        if (newDistance <= this.attackRange && this.stats.currentPA >= 3) {
            await this.delay(300);
            await this.attackTarget(player);
        }

        console.log(`[Enemy AI] ${this.name} termina su turno`);
    }

    /**
     * Ataca al objetivo
     */
    async attackTarget(target: BaseEntity): Promise<void> {
        console.log(`[Enemy] ${this.name} ataca a ${target.name || 'Player'}!`);

        this.stats.currentPA -= 3;

        // Efecto visual de ataque
        this.scene.tweens.add({
            targets: this.graphics,
            scaleX: 1.2,
            scaleY: 1.2,
            duration: 100,
            yoyo: true
        });

        await this.delay(200);

        // Calcular daño
        const damage = Math.floor(this.attackDamage * (0.9 + Math.random() * 0.2));
        target.takeDamage(damage, 'neutral');
        this.scene.events.emit('combat-log', `${this.name} golpea a ${target.name}: -${damage} HP`);

        // Mostrar número de daño
        const { x: targetIsoX, y: targetIsoY } = this.map.cartesianToIsometric(target.gridX, target.gridY);
        const text = this.scene.add.text(targetIsoX, targetIsoY - 40, `-${damage}`, {
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ff4444',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(1000);

        this.scene.tweens.add({
            targets: text,
            y: targetIsoY - 80,
            alpha: 0,
            duration: 1000,
            onComplete: () => text.destroy()
        });
    }
}
