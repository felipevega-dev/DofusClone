/**
 * EnemyGroup.js - Representa un grupo de enemigos en el mapa de exploración
 * Cada grupo tiene 1-4 enemigos que se transferirán al combate
 */

import Phaser from 'phaser';
import { Enemy } from '../entities/Enemy.js';
import { getEnemyConfig } from '../data/EnemyData.js';

type WorldSceneLike = Phaser.Scene & {
    player?: any;
};

interface EnemyGroupEntry {
    name?: string;
    color?: number;
    stats?: { level?: number };
}

interface EnemyGroupSpawnConfig {
    name?: string;
    type?: string;
    size?: number;
    composition?: EnemyGroupEntry[];
}

export class EnemyGroup {
    scene: WorldSceneLike;
    map: any;
    gridX: number;
    gridY: number;
    name: string;
    mainType: string;
    groupSize: number;
    composition: EnemyGroupEntry[];
    averageLevel: number;
    graphics: Phaser.GameObjects.Graphics | null;
    groupIndicator: Phaser.GameObjects.Text | null;
    levelIndicator: Phaser.GameObjects.Text | null;
    tooltip: Phaser.GameObjects.Text | null;
    hitZone: Phaser.GameObjects.Zone | null;
    isInteractive: boolean;
    lastMoveTime: number;
    moveInterval: number;
    isMoving: boolean;

    constructor(scene: WorldSceneLike, map: any, gridX: number, gridY: number, config: EnemyGroupSpawnConfig = {}) {
        this.scene = scene;
        this.map = map;
        this.gridX = gridX;
        this.gridY = gridY;

        // Nombre del grupo
        this.name = config.name || 'Grupo Enemigo';

        // Tipo principal de enemigo (para el icono)
        this.mainType = config.type || 'goblin';

        // Número de enemigos (1-4)
        this.groupSize = config.size || Math.floor(Math.random() * 4) + 1;

        // Composición del grupo (array de configs)
        this.composition = config.composition || this.generateComposition();

        // Nivel promedio del grupo
        this.averageLevel = this.calculateAverageLevel();

        // Sprite visual en el mapa
        this.graphics = null;
        this.groupIndicator = null;

        // Interactivo
        this.isInteractive = true;

        // Crear visual
        this.createVisual();

        // Movimiento aleatorio
        this.lastMoveTime = 0;
        this.moveInterval = 5000; // 5 segundos
        this.isMoving = false;
    }

    /**
     * Genera composición aleatoria del grupo
     */
    generateComposition(): EnemyGroupEntry[] {
        // Tipos disponibles (hardcoded por ahora, o pasados por config)
        const availableTypes = ['goblin', 'skeleton', 'wolf', 'orc', 'slime'];

        const mainType = this.mainType;
        const composition = [];

        for (let i = 0; i < this.groupSize; i++) {
            if (i === 0) {
                // Primer enemigo siempre es el tipo principal (con variación aleatoria)
                composition.push(getEnemyConfig(mainType));
            } else {
                // Resto puede variar (70% mismo tipo, 30% diferente)
                if (Math.random() < 0.7) {
                    composition.push(getEnemyConfig(mainType));
                } else {
                    const randomType = availableTypes[Math.floor(Math.random() * availableTypes.length)];
                    composition.push(getEnemyConfig(randomType));
                }
            }
        }

        return composition;
    }

    /**
     * Calcula nivel promedio del grupo
     */
    calculateAverageLevel(): number {
        let totalLevel = 0;
        for (const enemyConfig of this.composition) {
            totalLevel += enemyConfig.stats.level || 1;
        }
        return Math.round(totalLevel / this.composition.length);
    }

    /**
     * Crea el visual del grupo en el mapa
     */
    createVisual(): void {
        const { x: isoX, y: isoY } = this.map.cartesianToIsometric(this.gridX, this.gridY);

        // Gráfico principal (representante del grupo)
        this.graphics = this.scene.add.graphics();
        this.graphics.setPosition(isoX, isoY);

        // Config del tipo principal (usamos el primero de la composición si existe, sino generamos uno)
        const leaderConfig = this.composition[0] || getEnemyConfig(this.mainType);
        const color = leaderConfig.color || 0xff0000;

        // Sombra
        this.graphics.fillStyle(0x000000, 0.3);
        this.graphics.fillEllipse(0, 4, 22, 7);

        // Cuerpo
        this.graphics.fillStyle(color, 1);
        this.graphics.fillEllipse(0, -10, 18, 24);

        // Cabeza
        this.graphics.fillStyle(Phaser.Display.Color.GetColor(
            ((color >> 16) & 0xFF) + 30,
            ((color >> 8) & 0xFF) + 30,
            (color & 0xFF) + 30
        ), 1);
        this.graphics.fillCircle(0, -24, 8);

        // Ojos
        this.graphics.fillStyle(0xffff00, 1);
        this.graphics.fillCircle(-2, -25, 2);
        this.graphics.fillCircle(2, -25, 2);

        // Indicador de tamaño del grupo
        this.groupIndicator = this.scene.add.text(isoX + 12, isoY - 35, `x${this.groupSize}`, {
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0, 0.5);

        // Indicador de nivel
        this.levelIndicator = this.scene.add.text(isoX - 15, isoY - 35, `Nv${this.averageLevel}`, {
            fontSize: '10px',
            color: '#ffcc00',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(1, 0.5);

        // Depth sorting
        this.updateDepth();

        // Hacer interactivo
        this.hitZone = this.scene.add.zone(isoX, isoY - 10, 40, 50)
            .setInteractive({ useHandCursor: true });

        this.hitZone.on('pointerover', () => {
            this.onHover();
        });

        this.hitZone.on('pointerout', () => {
            this.onHoverEnd();
        });

        this.hitZone.on('pointerdown', (pointer) => {
            this.onClick(pointer);
        });
    }

    /**
     * Actualiza depth para sorting isométrico
     */
    updateDepth(): void {
        const { y: isoY } = this.map.cartesianToIsometric(this.gridX, this.gridY);
        this.graphics.setDepth(isoY + 1);
        this.groupIndicator.setDepth(isoY + 2);
        this.levelIndicator.setDepth(isoY + 2);
    }

    /**
     * Hover sobre el grupo
     */
    onHover(): void {
        if (!this.isInteractive) return;

        // Efecto de highlight
        this.scene.tweens.add({
            targets: this.graphics,
            scaleX: 1.1,
            scaleY: 1.1,
            duration: 100
        });

        // Mostrar tooltip
        this.showTooltip();
    }

    /**
     * Fin de hover
     */
    onHoverEnd(): void {
        this.scene.tweens.add({
            targets: this.graphics,
            scaleX: 1,
            scaleY: 1,
            duration: 100
        });

        this.hideTooltip();
    }

    /**
     * Click en el grupo
     */
    onClick(pointer: Phaser.Input.Pointer): void {
        if (!this.isInteractive) return;

        if (pointer && pointer.event && typeof pointer.event.stopPropagation === 'function') {
            pointer.event.stopPropagation();
        }
        if (pointer && pointer.event && typeof pointer.event.preventDefault === 'function') {
            pointer.event.preventDefault();
        }

        // Emitir evento con la posición del click
        this.scene.events.emit('enemy-group-clicked', {
            group: this,
            x: pointer.x,
            y: pointer.y
        });
    }

    /**
     * Muestra tooltip del grupo
     */
    showTooltip(): void {
        if (this.tooltip) return;

        const { x: isoX, y: isoY } = this.map.cartesianToIsometric(this.gridX, this.gridY);

        // Construir texto del tooltip
        const compositionText = this.composition.map(config => {
            return config.name;
        }).join(', ');

        this.tooltip = this.scene.add.text(isoX, isoY - 55, `${this.name}\n${compositionText}`, {
            fontSize: '11px',
            color: '#ffffff',
            backgroundColor: '#222222',
            padding: { x: 6, y: 4 },
            align: 'center'
        }).setOrigin(0.5, 1).setDepth(3000);
    }

    /**
     * Oculta tooltip
     */
    hideTooltip(): void {
        if (this.tooltip) {
            this.tooltip.destroy();
            this.tooltip = null;
        }
    }

    /**
     * Genera instancias de Enemy para el combate
     */
    spawnEnemiesForCombat(combatPositions: { x: number; y: number }[], arenaMap: any): Enemy[] {
        const enemies = [];

        for (let i = 0; i < this.composition.length; i++) {
            const config = this.composition[i];

            // Posición en el combate
            const pos = combatPositions[i] || { x: 2 + i, y: 2 };

            // Usar el mapa de la arena, no el del grupo (exploración)
            const enemy = new Enemy(this.scene, arenaMap, pos.x, pos.y, config);
            enemies.push(enemy);
        }

        return enemies;
    }

    /**
     * Oculta el grupo (cuando entra en combate)
     */
    hide(): void {
        this.isInteractive = false;
        this.graphics.setVisible(false);
        this.groupIndicator.setVisible(false);
        this.levelIndicator.setVisible(false);
        this.hitZone.disableInteractive();
        this.hideTooltip();
    }

    /**
     * Muestra el grupo (al salir del combate)
     */
    show(): void {
        this.isInteractive = true;
        this.graphics.setVisible(true);
        this.groupIndicator.setVisible(true);
        this.levelIndicator.setVisible(true);
        this.hitZone.setInteractive({ useHandCursor: true });
    }

    /**
     * Actualiza el estado del grupo
     */
    update(time: number, delta: number): void {
        if (!this.isInteractive || this.isMoving) return;

        if (time - this.lastMoveTime > this.moveInterval) {
            this.lastMoveTime = time;
            // Variación aleatoria para que no se muevan todos a la vez exacta
            this.moveInterval = 4000 + Math.random() * 3000;
            this.moveRandomly();
        }
    }

    /**
     * Mueve el grupo a una casilla adyacente aleatoria
     */
    moveRandomly(): void {
        const adjacents = [
            { x: this.gridX - 1, y: this.gridY },
            { x: this.gridX + 1, y: this.gridY },
            { x: this.gridX, y: this.gridY - 1 },
            { x: this.gridX, y: this.gridY + 1 }
        ];

        // Filtrar válidos
        const validMoves = adjacents.filter(pos => {
            // Verificar limites y obstacles
            if (!this.map.isWalkable(pos.x, pos.y)) return false;

            // Verificar si hay otro grupo o entidad (opcional, para evitar solapamiento visual excesivo)
            // Por ahora permitimos solapamiento suave o simplemente confiamos en isWalkable
            // WorldScene maneja isWalkable para obstáculos estáticos.

            // Evitar moverse a donde está el player
            if (this.scene.player.gridX === pos.x && this.scene.player.gridY === pos.y) return false;

            return true;
        });

        if (validMoves.length > 0) {
            const target = validMoves[Math.floor(Math.random() * validMoves.length)];
            this.animateMove(target.x, target.y);
        }
    }

    /**
     * Anima el movimiento
     */
    animateMove(targetGridX: number, targetGridY: number): void {
        this.isMoving = true;

        const { x: targetX, y: targetY } = this.map.cartesianToIsometric(targetGridX, targetGridY);

        // Mover gráficos
        this.scene.tweens.add({
            targets: [this.graphics, this.groupIndicator, this.levelIndicator],
            x: targetX, // Esto mueve relativo si no son containers, pero graphics setPosition usa absoluto.
            // Para Text y Graphics creados en scene, setPosition es absoluto.
            // PERO, groupIndicator se creo relativo a isoX? 
            // Revisando createVisual:
            // this.graphics.setPosition(isoX, isoY);
            // this.groupIndicator... text(isoX + 12 ...
            // Si animamos 'x' y 'y', necesitamos calcular el delta o moverlos individualmente a sus nuevas posiciones absolutas.

            // Mejor approach: Animar un valor 'progress' y actualizar posiciones en onUpdate, 
            // O simplemente mover cada elemento a su destino final.

            // Vamos a mover cada elemento a su offset correcto
            // Graphics: targetX, targetY
            // Indicator: targetX + 12, targetY - 35
            // Level: targetX - 15, targetY - 35

            // Simplificación: usaremos targets múltiples con props distintos? No, tweens no soporta offsets por target.
            // Hacemos un tween para el graphics y actualizamos los textos en onUpdate o con tweens separados.

            duration: 500,
            onStart: () => {
                // Actualizar logica grid inmedata o al final? Al final para evitar clicks raros durante movimiento
            },

            // Haremos 3 tweens sincronizados o un container (pero no tengo container facil aqui refactorizando)
            // Moveremos manualmente en onUpdate
        });

        const startX = this.graphics.x;
        const startY = this.graphics.y;

        this.scene.tweens.add({
            targets: { val: 0 },
            val: 1,
            duration: 1000, // Lento y pesado
            ease: 'Power2',
            onUpdate: (tween) => {
                const tweenTarget = tween.targets[0] as { val: number };
                const val = tweenTarget.val;
                const curX = Phaser.Math.Interpolation.Linear([startX, targetX], val);
                const curY = Phaser.Math.Interpolation.Linear([startY, targetY], val);

                this.graphics.setPosition(curX, curY);
                this.groupIndicator.setPosition(curX + 12, curY - 35);
                this.levelIndicator.setPosition(curX - 15, curY - 35);

                // Mover zona de click también
                this.hitZone.setPosition(curX, curY - 10);

                // Depth update
                this.graphics.setDepth(curY + 1);
                this.groupIndicator.setDepth(curY + 2);
                this.levelIndicator.setDepth(curY + 2);
            },
            onComplete: () => {
                this.gridX = targetGridX;
                this.gridY = targetGridY;
                this.isMoving = false;
                this.updateDepth();
            }
        });
    }

    /**
     * Destruye el grupo (tras derrota)
     */
    destroy(): void {
        this.hideTooltip();
        this.graphics.destroy();
        this.groupIndicator.destroy();
        this.levelIndicator.destroy();
        this.hitZone.destroy();
    }
}
