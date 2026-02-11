/**
 * CombatArena.ts - Arena de combate separada de la exploración
 * Genera un mapa de combate limpio sin los obstáculos del mapa de exploración
 */

import { IsometricMap } from './IsometricMap.js';

interface GridPos {
    x: number;
    y: number;
}

export class CombatArena {
    scene: any;
    gridWidth: number;
    gridHeight: number;
    map: IsometricMap | null;
    borderObstacles: GridPos[];
    playerSpawnPositions: GridPos[];
    enemySpawnPositions: GridPos[];
    preparationGraphics: any[];

    constructor(scene: any, gridWidth: number = 12, gridHeight: number = 12) {
        this.scene = scene;
        this.gridWidth = gridWidth;
        this.gridHeight = gridHeight;

        // Mapa de la arena
        this.map = null;

        // Obstáculos decorativos en los bordes
        this.borderObstacles = [];

        // Posiciones de spawn
        this.playerSpawnPositions = [];
        this.enemySpawnPositions = [];

        // Elementos visuales de preparación
        this.preparationGraphics = [];
    }

    /**
     * Crea el mapa de la arena de combate
     */
    create(anchor?: { worldX: number; worldY: number; gridX?: number; gridY?: number }): IsometricMap {
        // Crear mapa isométrico limpio
        this.map = new IsometricMap(this.scene, this.gridWidth, this.gridHeight);

        // Definir posiciones de spawn
        this.defineSpawnPositions();

        // Ajustar offset para anclar el combate al punto del jugador
        if (anchor) {
            const anchorGridX = anchor.gridX ?? this.playerSpawnPositions[0].x;
            const anchorGridY = anchor.gridY ?? this.playerSpawnPositions[0].y;
            this.map.offsetX = anchor.worldX - (anchorGridX - anchorGridY) * (this.map.tileWidth / 2);
            this.map.offsetY = anchor.worldY - (anchorGridX + anchorGridY) * (this.map.tileHeight / 2);
        }

        this.map.drawGrid();

        // Añadir bordes decorativos (no bloquean el centro)
        this.addBorderObstacles();

        return this.map;
    }

    /**
     * Añade obstáculos solo en los bordes extremos (sin afectar zonas de spawn)
     */
    addBorderObstacles(): void {
        const borderTiles: Array<{ x: number; y: number; type: string }> = [];

        // Solo bordes extremos (fila 0 y última fila)
        for (let x = 0; x < this.gridWidth; x++) {
            if (Math.random() < 0.4) borderTiles.push({ x, y: 0, type: 'rock' });
            if (Math.random() < 0.4) borderTiles.push({ x, y: this.gridHeight - 1, type: 'rock' });
        }

        // Solo columnas 0 y 11 (extremos), sin tocar columnas 2-3 ni 8-9
        for (let y = 1; y < this.gridHeight - 1; y++) {
            if (Math.random() < 0.3) borderTiles.push({ x: 0, y, type: 'tree' });
            if (Math.random() < 0.3) borderTiles.push({ x: this.gridWidth - 1, y, type: 'tree' });
        }

        // Añadir obstáculos
        for (const obs of borderTiles) {
            this.map?.addObstacle(obs.x, obs.y, obs.type);
        }

        this.borderObstacles = borderTiles;
    }

    /**
     * Define posiciones de spawn para jugador y enemigos (6 cada uno)
     */
    defineSpawnPositions(): void {
        const midY = Math.floor(this.gridHeight / 2);

        // Jugador/aliados en lado izquierdo (columnas 2-3) - 6 posiciones
        this.playerSpawnPositions = [
            { x: 2, y: midY - 1 },
            { x: 2, y: midY },
            { x: 2, y: midY + 1 },
            { x: 3, y: midY - 1 },
            { x: 3, y: midY },
            { x: 3, y: midY + 1 }
        ];

        // Enemigos en lado derecho (columnas 8-9 para mapa 12x12) - 6 posiciones
        const rightCol = this.gridWidth - 4; // 8
        this.enemySpawnPositions = [
            { x: rightCol, y: midY - 1 },
            { x: rightCol, y: midY },
            { x: rightCol, y: midY + 1 },
            { x: rightCol + 1, y: midY - 1 },
            { x: rightCol + 1, y: midY },
            { x: rightCol + 1, y: midY + 1 }
        ];
    }

    /**
     * Destaca visualmente las zonas de spawn
     */
    showPreparationZones(): void {
        if (!this.map) return;
        // Zona de jugador (azul sutil - INTERACTIVO)
        for (const pos of this.playerSpawnPositions) {
            const { x: isoX, y: isoY } = this.map.cartesianToIsometric(pos.x, pos.y);

            // Tile interactivo
            // Hack para detectar click más fácil: usar un sprite/zone
            const zone = this.scene.add.graphics();
            zone.fillStyle(0x4488ff, 0.4);
            zone.beginPath();
            zone.moveTo(isoX, isoY - this.map.tileHeight / 2);
            zone.lineTo(isoX + this.map.tileWidth / 2, isoY);
            zone.lineTo(isoX, isoY + this.map.tileHeight / 2);
            zone.lineTo(isoX - this.map.tileWidth / 2, isoY);
            zone.closePath();
            zone.fillPath();
            zone.setDepth(5);

            // Animación de pulso
            this.scene.tweens.add({
                targets: zone,
                alpha: 0.2,
                duration: 1000,
                yoyo: true,
                repeat: -1
            });

            this.preparationGraphics.push(zone);
        }

        // Zona de enemigos (rojo sutil - SOLO VISUAL)
        for (const pos of this.enemySpawnPositions) {
            const { x: isoX, y: isoY } = this.map.cartesianToIsometric(pos.x, pos.y);
            const marker = this.scene.add.graphics();
            marker.fillStyle(0xff4444, 0.4);
            marker.beginPath();
            marker.moveTo(isoX, isoY - this.map.tileHeight / 2);
            marker.lineTo(isoX + this.map.tileWidth / 2, isoY);
            marker.lineTo(isoX, isoY + this.map.tileHeight / 2);
            marker.lineTo(isoX - this.map.tileWidth / 2, isoY);
            marker.closePath();
            marker.fillPath();
            marker.setDepth(5);
            this.preparationGraphics.push(marker);
        }
    }

    hidePreparationZones(): void {
        for (const g of this.preparationGraphics) {
            g.destroy();
        }
        this.preparationGraphics = [];
    }

    /**
     * Devuelve una posición válida aleatoria para un enemigo
     */
    getRandomEnemySpawn(usedPositions: GridPos[]): GridPos {
        // Filtrar posiciones no usadas
        const available = this.enemySpawnPositions.filter(p => !usedPositions.some(u => u.x === p.x && u.y === p.y));

        if (available.length === 0) return { x: 10, y: 10 }; // Fallback

        return available[Math.floor(Math.random() * available.length)];
    }

    /**
     * Verifica si una posición es válida para spawn de jugador
     */
    isValidPlayerSpawn(x: number, y: number): boolean {
        return this.playerSpawnPositions.some(p => p.x === x && p.y === y);
    }

    /**
     * Obtiene posición de spawn para el jugador
     */
    getPlayerSpawn(): GridPos {
        return this.playerSpawnPositions[0];
    }

    /**
     * Obtiene posiciones de spawn para enemigos
     */
    getEnemySpawns(count: number): GridPos[] {
        const used: GridPos[] = [];
        const result: GridPos[] = [];
        for (let i = 0; i < count; i++) {
            const pos = this.getRandomEnemySpawn(used);
            used.push(pos);
            result.push(pos);
        }
        return result;
    }

    /**
     * Destruye la arena y sus recursos
     */
    destroy(): void {
        if (this.map) {
            this.map.destroy();
            this.map = null;
        }

        this.hidePreparationZones(); // Limpia preparationGraphics

        this.playerSpawnPositions = [];
        this.enemySpawnPositions = [];
        this.borderObstacles = [];
        this.scene = null;

        console.log('[CombatArena] Destroyed');
    }
}
