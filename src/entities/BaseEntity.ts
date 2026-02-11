/**
 * BaseEntity.js - Clase base para todas las entidades del juego
 * Player, Enemy, Summon heredan de esta clase
 * Contiene lógica compartida: stats, movimiento, HP, renderizado
 */

import type Phaser from 'phaser';
import type { EntityConfig, EntityStats, GridPosition } from '../types/index.js';

interface IsometricMapLike {
    cartesianToIsometric(x: number, y: number): { x: number; y: number };
    isWalkable?(x: number, y: number): boolean;
}

export class BaseEntity {
    /**
     * @param {Phaser.Scene} scene - Escena de Phaser
     * @param {Object} map - Referencia al mapa isométrico
     * @param {number} gridX - Posición X en la grilla
     * @param {number} gridY - Posición Y en la grilla
     * @param {Object} config - Configuración de la entidad
     */
    scene: Phaser.Scene;
    map: IsometricMapLike;
    gridX: number;
    gridY: number;
    name: string;
    isAI: boolean;
    stats: EntityStats;
    isMoving: boolean;
    movementQueue: GridPosition[];
    graphics: Phaser.GameObjects.Graphics | null;
    healthBar: Phaser.GameObjects.Graphics | null;
    healthBarColor?: number;
    healthBarWidth?: number;

    constructor(scene: Phaser.Scene, map: IsometricMapLike, gridX: number, gridY: number, config: EntityConfig = {}) {
        this.scene = scene;
        this.map = map;

        // Posición en la grilla
        this.gridX = gridX;
        this.gridY = gridY;

        // Identificador
        this.name = config.name || 'Entity';
        this.isAI = config.isAI ?? false;

        // Stats base con defaults
        this.stats = {
            level: config.level || 1,
            vit: config.vit || 50,
            pa: config.pa || 6,
            pm: config.pm || 3,
            currentPA: config.pa || 6,
            currentPM: config.pm || 3,
            hp: config.hp || 50,
            maxHp: config.maxHp || 50,

            characteristics: {
                str: config.str || 10,
                int: config.int || 10,
                agi: config.agi || 5,
                cha: config.cha || 5,
                wis: config.wis || 10,
                fixedDamage: 0
            }
        };

        // Estado de movimiento
        this.isMoving = false;
        this.movementQueue = [];

        // Gráficos (se crean en subclases)
        this.graphics = null;
        this.healthBar = null;
    }

    // ==================== MOVIMIENTO ====================

    /**
     * Mueve la entidad a través de un camino
     * @param {Array} path - Array de {x, y} representando el camino
     * @param {boolean} consumePM - Si consume PM por cada tile (combate)
     */
    async moveTo(path: GridPosition[], consumePM: boolean = false): Promise<void> {
        if (!path || path.length === 0) {
            console.log(`[${this.name}] Camino vacío, no hay movimiento`);
            return;
        }

        if (this.isMoving) {
            console.log(`[${this.name}] Ya en movimiento, ignorando`);
            return;
        }

        this.isMoving = true;
        this.movementQueue = [...path];

        console.log(`[${this.name}] Iniciando movimiento: ${path.length} pasos`);

        for (const step of path) {
            if (consumePM) {
                if (this.stats.currentPM <= 0) {
                    console.log(`[${this.name}] Sin PM, movimiento detenido`);
                    break;
                }
                this.stats.currentPM--;
                this.scene.events.emit('entity-pm-changed', this, this.stats.currentPM);
            }

            await this.animateToTile(step.x, step.y);
        }

        this.isMoving = false;
        this.movementQueue = [];

        console.log(`[${this.name}] Movimiento completado. Posición: (${this.gridX}, ${this.gridY})`);
    }

    /**
     * Movimiento forzado sin consumir PM
     */
    async forceMoveTo(path: GridPosition[]): Promise<void> {
        if (!path || path.length === 0) {
            console.log(`[${this.name}] Camino vacío, no hay movimiento`);
            return;
        }

        if (this.isMoving) {
            console.log(`[${this.name}] Ya en movimiento, ignorando`);
            return;
        }

        this.isMoving = true;
        this.movementQueue = [...path];

        console.log(`[${this.name}] Iniciando movimiento forzado: ${path.length} pasos`);

        for (const step of path) {
            await this.animateToTile(step.x, step.y);
        }

        this.isMoving = false;
        this.movementQueue = [];

        console.log(`[${this.name}] Movimiento forzado completado. Posición: (${this.gridX}, ${this.gridY})`);
    }

    /**
     * Anima el movimiento a un tile específico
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
                    // Mover barra de vida si existe
                    if (this.healthBar) {
                        this.healthBar.setPosition(this.graphics.x, this.graphics.y - 40);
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

    // ==================== STATS Y TURNO ====================

    /**
     * Resetea los puntos de turno (PA y PM)
     */
    resetTurnPoints(): void {
        this.stats.currentPA = this.stats.pa;
        this.stats.currentPM = this.stats.pm;
        console.log(`[${this.name}] Turno reseteado - PA: ${this.stats.currentPA}, PM: ${this.stats.currentPM}`);
    }

    /**
     * Usa PA para una acción
     * @param {number} cost - Coste en PA
     * @returns {boolean} true si se pudo usar
     */
    usePA(cost: number): boolean {
        if (this.stats.currentPA >= cost) {
            this.stats.currentPA -= cost;
            this.scene.events.emit('entity-pa-changed', this, this.stats.currentPA);
            return true;
        }
        console.log(`[${this.name}] PA insuficiente`);
        return false;
    }

    // ==================== DAÑO Y CURACIÓN ====================

    /**
     * Recibe daño
     * @param {number} damage - Cantidad de daño
     * @param {string} element - Tipo de daño
     * @returns {boolean} true si la entidad murió
     */
    takeDamage(damage: number, element: string = 'neutral'): boolean {
        this.stats.hp -= damage;
        if (this.stats.hp < 0) this.stats.hp = 0;

        console.log(`[${this.name}] Daño recibido: ${damage} (${element}). HP: ${this.stats.hp}/${this.stats.maxHp}`);

        this.flashDamage();
        this.updateHealthBar();
        this.scene.events.emit('entity-hp-changed', this, this.stats.hp, this.stats.maxHp);

        return this.stats.hp <= 0;
    }

    /**
     * Curación
     * @param {number} amount - Cantidad de curación
     */
    heal(amount: number): void {
        const oldHp = this.stats.hp;
        this.stats.hp = Math.min(this.stats.hp + amount, this.stats.maxHp);
        const actualHeal = this.stats.hp - oldHp;

        console.log(`[${this.name}] Curado: ${actualHeal}. HP: ${this.stats.hp}/${this.stats.maxHp}`);

        this.updateHealthBar();
        this.scene.events.emit('entity-hp-changed', this, this.stats.hp, this.stats.maxHp);

        // Efecto visual de curación
        if (this.graphics) {
            this.scene.tweens.add({
                targets: this.graphics,
                alpha: 0.5,
                duration: 100,
                yoyo: true,
                repeat: 1
            });
        }
    }

    /**
     * Efecto visual al recibir daño
     */
    flashDamage() {
        if (!this.graphics) return;

        this.scene.tweens.add({
            targets: this.graphics,
            alpha: 0.3,
            duration: 100,
            yoyo: true,
            repeat: 2
        });
    }

    // ==================== RENDERIZADO ====================

    /**
     * Crea el sprite visual (implementar en subclases)
     */
    createSprite() {
        const { x: isoX, y: isoY } = this.map.cartesianToIsometric(this.gridX, this.gridY);

        this.graphics = this.scene.add.graphics();
        this.graphics.setPosition(isoX, isoY);
        this.updateDepth();
    }

    /**
     * Actualiza el depth para ordenamiento correcto
     */
    updateDepth() {
        if (!this.graphics) return;
        const { y: isoY } = this.map.cartesianToIsometric(this.gridX, this.gridY);
        this.graphics.setDepth(isoY + 1);
    }

    /**
     * Actualiza la posición visual basada en gridX/gridY
     */
    updateVisualPosition() {
        if (!this.graphics) return;
        const { x: isoX, y: isoY } = this.map.cartesianToIsometric(this.gridX, this.gridY);
        this.graphics.setPosition(isoX, isoY);
        this.updateDepth();

        if (this.healthBar) {
            this.healthBar.setPosition(isoX, isoY - 40);
        }
    }

    // ==================== BARRA DE VIDA ====================

    /**
     * Crea la barra de vida sobre la entidad
     * @param {number} width - Ancho de la barra
     * @param {number} color - Color de la barra (hex)
     */
    createHealthBar(width: number = 30, color: number = 0xff4444): void {
        const { x: isoX, y: isoY } = this.map.cartesianToIsometric(this.gridX, this.gridY);

        this.healthBar = this.scene.add.graphics();
        this.healthBar.setPosition(isoX, isoY - 40);
        this.healthBarColor = color;
        this.healthBarWidth = width;

        this.updateHealthBar();
    }

    /**
     * Actualiza la barra de vida
     */
    updateHealthBar(): void {
        if (!this.healthBar) return;

        const width = this.healthBarWidth || 30;
        const hpPercent = this.stats.hp / this.stats.maxHp;

        this.healthBar.clear();

        // Fondo
        this.healthBar.fillStyle(0x000000, 0.5);
        this.healthBar.fillRect(-width / 2, 0, width, 4);

        // Barra de vida
        this.healthBar.fillStyle(this.healthBarColor || 0xff4444, 1);
        this.healthBar.fillRect(-width / 2, 0, width * hpPercent, 4);

        // Borde
        this.healthBar.lineStyle(1, 0x000000, 0.8);
        this.healthBar.strokeRect(-width / 2, 0, width, 4);

        this.healthBar.setDepth(this.graphics ? this.graphics.depth + 1 : 1000);
    }

    // ==================== LIMPIEZA ====================

    /**
     * Limpia los recursos de la entidad
     */
    destroy(): void {
        if (this.graphics) {
            this.graphics.destroy();
            this.graphics = null;
        }
        if (this.healthBar) {
            this.healthBar.destroy();
            this.healthBar = null;
        }
        this.scene = null;
        this.map = null;
    }

    // ==================== HELPERS ====================

    /**
     * Helper para delays asíncronos
     * @param {number} ms - Milisegundos a esperar
     */
    delay(ms: number): Promise<void> {
        return new Promise(resolve => this.scene.time.delayedCall(ms, resolve));
    }
}
