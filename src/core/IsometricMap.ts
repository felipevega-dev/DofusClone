/**
 * IsometricMap.ts - Sistema de mapa isométrico
 * Maneja la grilla, conversión de coordenadas, obstáculos y renderizado de tiles
 */

interface TileStyle {
    tileColors: { main: number; alt: number; stroke: number; detail?: number };
    cliffColors: { dark: number; light: number };
    decorationDensity: number;
    obstacles?: string[];
    obstacleDensity?: number;
    background?: { top: number; bottom: number };
    overlay?: { type: 'road' | 'river' | 'bridge'; color: number; alpha?: number };
}

export class IsometricMap {
    scene: any;
    gridWidth: number;
    gridHeight: number;
    zoneConfig: any;
    tileStyleProvider: ((gridX: number, gridY: number) => TileStyle) | null;
    useBatchTiles: boolean;
    tileWidth: number;
    tileHeight: number;
    offsetX: number;
    offsetY: number;
    walkableMatrix: number[][];
    tilesContainer: any;
    tiles: any[];
    tileBatchGraphics: any;
    obstacles: any[];

    constructor(scene: any, gridWidth: number = 10, gridHeight: number = 10, zoneConfig: any = null) {
        this.scene = scene;
        this.gridWidth = gridWidth;
        this.gridHeight = gridHeight;
        this.zoneConfig = zoneConfig;
        this.tileStyleProvider = zoneConfig?.tileStyleProvider || null;
        this.useBatchTiles = gridWidth * gridHeight >= 400;

        // Dimensiones de cada tile isométrico (ratio 2:1)
        this.tileWidth = 64;
        this.tileHeight = 32;

        // Offset para el origen del mapa isométrico (0,0 cartesian)
        // Usamos 0 como base para que el centrado de cámara sea más directo
        this.offsetX = 0;
        this.offsetY = 0;

        // Matriz de tiles (1 = caminable, 0 = bloqueado)
        this.walkableMatrix = [];

        // Contenedor de gráficos para los tiles
        this.tilesContainer = scene.add.container(0, 0);

        // Array para guardar referencias a los tiles
        this.tiles = [];

        // Graphics batch (para mapas grandes)
        this.tileBatchGraphics = null;

        // Array de obstáculos visuales
        this.obstacles = [];

        this.initWalkableMatrix();
    }

    private getTileStyle(gridX: number, gridY: number): TileStyle {
        if (this.tileStyleProvider) return this.tileStyleProvider(gridX, gridY);
        if (this.zoneConfig?.tileStyleProvider) return this.zoneConfig.tileStyleProvider(gridX, gridY);

        return this.zoneConfig || {
            tileColors: { main: 0x3d5a3d, alt: 0x4a6b4a, stroke: 0x2d4a2d },
            cliffColors: { dark: 0x4a4a5a, light: 0x5a5a6a },
            decorationDensity: 0.2
        };
    }

    private getTileRandom(gridX: number, gridY: number, salt: number = 0): number {
        let n = gridX * 374761393 + gridY * 668265263 + salt * 1013904223;
        n = (n ^ (n >> 13)) >>> 0;
        n = (n * 1274126177) >>> 0;
        n = (n ^ (n >> 16)) >>> 0;
        return n / 4294967295;
    }

    private shiftColor(hex: number, amount: number): number {
        const r = Math.max(0, Math.min(255, ((hex >> 16) & 255) + Math.round(255 * amount)));
        const g = Math.max(0, Math.min(255, ((hex >> 8) & 255) + Math.round(255 * amount)));
        const b = Math.max(0, Math.min(255, (hex & 255) + Math.round(255 * amount)));
        return (r << 16) | (g << 8) | b;
    }

    /**
     * Inicializa la matriz de caminabilidad
     */
    initWalkableMatrix(): void {
        for (let y = 0; y < this.gridHeight; y++) {
            this.walkableMatrix[y] = [];
            for (let x = 0; x < this.gridWidth; x++) {
                this.walkableMatrix[y][x] = 1;
            }
        }
    }

    /**
     * Convierte coordenadas cartesianas (grid) a isométricas (pantalla)
     */
    cartesianToIsometric(gridX: number, gridY: number): { x: number; y: number } {
        // Safety check for undefined/null/NaN
        const gX = (typeof gridX === 'number' && !isNaN(gridX)) ? gridX : 0;
        const gY = (typeof gridY === 'number' && !isNaN(gridY)) ? gridY : 0;

        const isoX = (gX - gY) * (this.tileWidth / 2) + this.offsetX;
        const isoY = (gX + gY) * (this.tileHeight / 2) + this.offsetY;
        return { x: isoX, y: isoY };
    }

    /**
     * Convierte coordenadas isométricas (pantalla) a cartesianas (grid)
     */
    isometricToCartesian(screenX: number, screenY: number): { x: number; y: number } {
        const adjustedX = screenX - this.offsetX;
        const adjustedY = screenY - this.offsetY;

        const gridX = Math.floor((adjustedX / (this.tileWidth / 2) + adjustedY / (this.tileHeight / 2)) / 2);
        const gridY = Math.floor((adjustedY / (this.tileHeight / 2) - adjustedX / (this.tileWidth / 2)) / 2);

        return { x: gridX, y: gridY };
    }

    /**
     * Verifica si una posición está dentro de los límites
     */
    isInBounds(gridX: number, gridY: number): boolean {
        return gridX >= 0 && gridX < this.gridWidth &&
            gridY >= 0 && gridY < this.gridHeight;
    }

    /**
     * Verifica si un tile es caminable
     */
    isWalkable(gridX: number, gridY: number): boolean {
        if (!this.isInBounds(gridX, gridY)) return false;
        return this.walkableMatrix[gridY][gridX] === 1;
    }

    /**
     * Bloquea un tile (para obstáculos)
     */
    setBlocked(gridX: number, gridY: number): void {
        if (this.isInBounds(gridX, gridY)) {
            this.walkableMatrix[gridY][gridX] = 0;
        }
    }

    /**
     * Dibuja la grilla isométrica completa
     */
    drawGrid(): void {
        if (this.useBatchTiles) {
            if (this.tileBatchGraphics) {
                this.tileBatchGraphics.destroy();
            }
            this.tileBatchGraphics = this.scene.add.graphics();
            this.tileBatchGraphics.setDepth(0);
            this.tilesContainer.add(this.tileBatchGraphics);

            for (let y = 0; y < this.gridHeight; y++) {
                for (let x = 0; x < this.gridWidth; x++) {
                    this.drawTileToGraphics(this.tileBatchGraphics, x, y, false);
                }
            }

            return;
        }

        for (let y = 0; y < this.gridHeight; y++) {
            for (let x = 0; x < this.gridWidth; x++) {
                this.drawTile(x, y);
            }
        }
    }

    /**
     * Dibuja un tile individual como rombo con profundidad (efecto isla flotante)
     */
    drawTile(gridX: number, gridY: number): void {
        const graphics = this.scene.add.graphics();
        this.drawTileToGraphics(graphics, gridX, gridY, true);
        this.tilesContainer.add(graphics);
    }

    private drawTileToGraphics(graphics: any, gridX: number, gridY: number, trackTile: boolean): void {
        const { x: isoX, y: isoY } = this.cartesianToIsometric(gridX, gridY);

        // Configuracion de colores desde la zona o por defecto
        const style = this.getTileStyle(gridX, gridY);
        const colors = style.tileColors;
        const cliffColors = style.cliffColors;

        const isEven = (gridX + gridY) % 2 === 0;
        let fillColor = isEven ? colors.main : colors.alt;

        const variant = this.getTileRandom(gridX, gridY, 3);
        if (variant > 0.82) {
            fillColor = this.shiftColor(fillColor, 0.06);
        } else if (variant < 0.18) {
            fillColor = this.shiftColor(fillColor, -0.08);
        }

        let strokeColor = colors.stroke;

        const isRiver = style.overlay?.type === 'river';
        if (isRiver) {
            fillColor = style.overlay?.color ?? 0x4fa3d9;
            strokeColor = this.shiftColor(fillColor, -0.25);
            this.setBlocked(gridX, gridY);
        }

        // Configuración de profundidad (roca/tierra)
        const depth = 20;

        // 1. DIBUJAR LOS LATERALES (ROCA) - Se dibujan "detrás" de la cara superior

        // Cara izquierda
        graphics.fillStyle(cliffColors.dark, 1);
        graphics.beginPath();
        graphics.moveTo(isoX - this.tileWidth / 2, isoY); // Punta izquierda
        graphics.lineTo(isoX, isoY + this.tileHeight / 2); // Punta abajo
        graphics.lineTo(isoX, isoY + this.tileHeight / 2 + depth); // Abajo + profundidad
        graphics.lineTo(isoX - this.tileWidth / 2, isoY + depth); // Izquierda + profundidad
        graphics.closePath();
        graphics.fillPath();

        // Cara derecha
        graphics.fillStyle(cliffColors.light, 1);
        graphics.beginPath();
        graphics.moveTo(isoX, isoY + this.tileHeight / 2); // Punta abajo
        graphics.lineTo(isoX + this.tileWidth / 2, isoY); // Punta derecha
        graphics.lineTo(isoX + this.tileWidth / 2, isoY + depth); // Derecha + profundidad
        graphics.lineTo(isoX, isoY + this.tileHeight / 2 + depth); // Abajo + profundidad
        graphics.closePath();
        graphics.fillPath();

        // 2. DIBUJAR LA SUPERFICIE
        graphics.fillStyle(fillColor, 1);
        if (isRiver) {
            graphics.lineStyle(0);
        } else {
            graphics.lineStyle(1, strokeColor, 0.8);
        }

        graphics.beginPath();
        graphics.moveTo(isoX, isoY - this.tileHeight / 2); // Arriba
        graphics.lineTo(isoX + this.tileWidth / 2, isoY); // Derecha
        graphics.lineTo(isoX, isoY + this.tileHeight / 2); // Abajo
        graphics.lineTo(isoX - this.tileWidth / 2, isoY); // Izquierda
        graphics.closePath();
        graphics.fillPath();
        if (!isRiver) {
            graphics.strokePath();
        }

        // 2.1 Overlay simple (caminos/rios)
        if (style.overlay && !isRiver) {
            const overlayAlpha = style.overlay.alpha ?? 0.7;
            const insetW = this.tileWidth * 0.35;
            const insetH = this.tileHeight * 0.35;

            graphics.fillStyle(style.overlay.color, overlayAlpha);
            graphics.beginPath();
            graphics.moveTo(isoX, isoY - insetH);
            graphics.lineTo(isoX + insetW, isoY);
            graphics.lineTo(isoX, isoY + insetH);
            graphics.lineTo(isoX - insetW, isoY);
            graphics.closePath();
            graphics.fillPath();
        }

        // 3. DECORACIONES (Hierba, piedras pequenas)
        if (!isRiver && style && this.getTileRandom(gridX, gridY, 7) < style.decorationDensity) {
            this.drawDecoration(graphics, isoX, isoY, style, gridX, gridY);
        }

        if (trackTile) {
            this.tiles.push({
                graphics,
                gridX,
                gridY,
                isoX,
                isoY
            });
            graphics.setDepth(isoY);
        }
    }

    drawDecoration(graphics: any, isoX: number, isoY: number, style: TileStyle, gridX: number, gridY: number): void {
        const type = this.getTileRandom(gridX, gridY, 11);
        // Hierba
        if (type < 0.6) {
            graphics.lineStyle(0);
            graphics.fillStyle(0x000000, 0.2); // Sombra
            graphics.fillEllipse(isoX, isoY + 2, 8, 4);

            graphics.fillStyle(style.tileColors.stroke, 1); // Color hierba oscuro
            // Dibujar 2-3 briznas
            graphics.beginPath();
            graphics.moveTo(isoX - 2, isoY); graphics.lineTo(isoX - 3, isoY - 6); graphics.lineTo(isoX - 1, isoY);
            graphics.moveTo(isoX, isoY); graphics.lineTo(isoX, isoY - 8); graphics.lineTo(isoX + 1, isoY);
            graphics.moveTo(isoX + 2, isoY); graphics.lineTo(isoX + 3, isoY - 5); graphics.lineTo(isoX + 2, isoY);
            graphics.fillPath();
        }
        // Flor (si aplica)
        else if (type < 0.7 && style.obstacles && style.obstacles.includes('flower')) {
            graphics.fillStyle(0xffaabb, 1);
            graphics.fillCircle(isoX, isoY - 4, 3);
            graphics.fillStyle(0xffff00, 1);
            graphics.fillCircle(isoX, isoY - 4, 1);
        }
        // Piedra pequeña
        else if (type > 0.9) {
            graphics.fillStyle(0x888888, 1);
            graphics.fillCircle(isoX + 5, isoY + 2, 3);
        }
    }

    generateProceduralObstacles(options: {
        density?: number;
        avoidPositions?: Array<{ x: number; y: number }>;
        avoidRadius?: number;
        resolver?: (gridX: number, gridY: number, style: TileStyle, rand: number) => string | null;
    } = {}): Array<{ x: number; y: number; type: string }> {
        const density = options.density ?? 0.06;
        const avoidPositions = options.avoidPositions || [];
        const avoidRadius = options.avoidRadius ?? 3;
        const obstacles: Array<{ x: number; y: number; type: string }> = [];

        for (let y = 0; y < this.gridHeight; y++) {
            for (let x = 0; x < this.gridWidth; x++) {
                if (!this.isWalkable(x, y)) continue;

                const nearAvoid = avoidPositions.some(pos => {
                    const dx = pos.x - x;
                    const dy = pos.y - y;
                    return Math.abs(dx) <= avoidRadius && Math.abs(dy) <= avoidRadius;
                });
                if (nearAvoid) continue;

                const style = this.getTileStyle(x, y);
                if (style.overlay && (style.overlay.type === 'road' || style.overlay.type === 'bridge')) {
                    continue;
                }
                const localDensity = style.obstacleDensity ?? density;
                const rand = this.getTileRandom(x, y, 19);
                if (rand > localDensity) continue;

                let type: string | null = null;
                if (options.resolver) {
                    type = options.resolver(x, y, style, rand);
                }

                if (!type && style.obstacles && style.obstacles.length > 0) {
                    const idx = Math.floor(this.getTileRandom(x, y, 23) * style.obstacles.length);
                    type = style.obstacles[idx];
                }

                if (type) {
                    obstacles.push({ x, y, type });
                }
            }
        }

        this.addObstacles(obstacles);
        return obstacles;
    }

    getCenterTile(): { x: number; y: number } {
        return {
            x: Math.floor(this.gridWidth / 2),
            y: Math.floor(this.gridHeight / 2)
        };
    }

    /**
     * Añade obstáculos al mapa (rocas, árboles)
     */
    addObstacles(obstacleList: Array<{ x: number; y: number; type: string }>): void {
        for (const obs of obstacleList) {
            this.addObstacle(obs.x, obs.y, obs.type);
        }
    }

    clearObstacleAt(gridX: number, gridY: number): void {
        const index = this.obstacles.findIndex(obs => obs.gridX === gridX && obs.gridY === gridY);
        if (index === -1) return;
        const obstacle = this.obstacles[index];
        if (obstacle.graphics) obstacle.graphics.destroy();
        this.obstacles.splice(index, 1);
        if (this.isInBounds(gridX, gridY)) {
            this.walkableMatrix[gridY][gridX] = 1;
        }
    }

    /**
     * Añade un obstáculo individual
     */
    addObstacle(gridX: number, gridY: number, type: string = 'rock'): void {
        if (!this.isInBounds(gridX, gridY)) return;

        const overlayType = this.getTileStyle(gridX, gridY).overlay?.type;
        if (overlayType === 'road' || overlayType === 'bridge' || overlayType === 'river') return;

        // Marcar como no caminable
        this.setBlocked(gridX, gridY);

        const { x: isoX, y: isoY } = this.cartesianToIsometric(gridX, gridY);
        const graphics = this.scene.add.graphics();

        switch (type) {
            case 'rock':
            case 'rock_large':
                // Roca rugosa
                graphics.fillStyle(0x666677, 1);
                graphics.fillEllipse(isoX, isoY - 8, 24, 16);
                graphics.fillStyle(0x555566, 1);
                graphics.fillEllipse(isoX - 3, isoY - 10, 18, 12);
                graphics.fillStyle(0x777788, 1);
                graphics.fillEllipse(isoX + 4, isoY - 6, 10, 8);
                // Sombra base
                graphics.fillStyle(0x000000, 0.2);
                graphics.fillEllipse(isoX, isoY + 4, 20, 6);
                break;

            case 'tree':
                // Árbol caducifolio (copa redonda)
                graphics.fillStyle(0x654321, 1); // Tronco
                graphics.fillRect(isoX - 4, isoY - 20, 8, 20);

                graphics.fillStyle(0x228822, 1); // Copa
                graphics.fillCircle(isoX, isoY - 30, 18);
                graphics.fillStyle(0x33aa33, 1); // Brillo
                graphics.fillCircle(isoX - 5, isoY - 35, 12);

                graphics.fillStyle(0x000000, 0.2); // Sombra
                graphics.fillEllipse(isoX, isoY + 4, 24, 8);
                break;

            case 'pine_tree':
                // Pino (triangular)
                graphics.fillStyle(0x3e2723, 1); // Tronco oscuro
                graphics.fillRect(isoX - 3, isoY - 15, 6, 15);

                // Capas de hojas
                graphics.fillStyle(0x1b5e20, 1);
                graphics.beginPath();
                graphics.moveTo(isoX, isoY - 50);
                graphics.lineTo(isoX + 15, isoY - 20);
                graphics.lineTo(isoX - 15, isoY - 20);
                graphics.closePath();
                graphics.fillPath();

                graphics.fillStyle(0x2e7d32, 1);
                graphics.beginPath();
                graphics.moveTo(isoX, isoY - 40);
                graphics.lineTo(isoX + 12, isoY - 15);
                graphics.lineTo(isoX - 12, isoY - 15);
                graphics.closePath();
                graphics.fillPath();

                graphics.fillStyle(0x000000, 0.2);
                graphics.fillEllipse(isoX, isoY + 2, 20, 6);
                break;

            case 'dead_tree':
                // Árbol muerto (sin hojas)
                graphics.fillStyle(0x4e342e, 1);
                graphics.fillRect(isoX - 3, isoY - 20, 6, 20);
                // Ramas
                graphics.lineStyle(3, 0x4e342e);
                graphics.beginPath();
                graphics.moveTo(isoX, isoY - 15); graphics.lineTo(isoX - 10, isoY - 25);
                graphics.moveTo(isoX, isoY - 10); graphics.lineTo(isoX + 8, isoY - 20);
                graphics.strokePath();

                graphics.fillStyle(0x000000, 0.2);
                graphics.fillEllipse(isoX, isoY + 4, 18, 6);
                break;

            case 'ruin_pillar':
                // Pilar de piedra roto
                graphics.fillStyle(0x78909c, 1);
                graphics.fillRect(isoX - 6, isoY - 30, 12, 30);
                graphics.fillStyle(0x546e7a, 1); // Grietas
                graphics.fillRect(isoX - 2, isoY - 20, 2, 10);

                // Musgo
                graphics.fillStyle(0x33691e, 0.8);
                graphics.fillCircle(isoX - 4, isoY - 5, 4);

                graphics.fillStyle(0x000000, 0.2);
                graphics.fillEllipse(isoX, isoY + 2, 22, 8);
                break;

            case 'water_pool':
            case 'water':
                // Charco/Agua (ahora más visual)
                graphics.fillStyle(0x29b6f6, 0.6);
                graphics.fillEllipse(isoX, isoY, 28, 14);
                graphics.lineStyle(1, 0xffffff, 0.5);
                graphics.strokeEllipse(isoX, isoY, 26, 12);
                break;

            case 'bush':
                // Arbusto
                graphics.fillStyle(0x33691e, 1);
                graphics.fillCircle(isoX - 5, isoY - 4, 8);
                graphics.fillCircle(isoX + 5, isoY - 6, 9);
                graphics.fillStyle(0x558b2f, 1);
                graphics.fillCircle(isoX, isoY - 8, 8);
                break;

            default:
                // Fallback a roca simple
                graphics.fillStyle(0x666677, 1);
                graphics.fillEllipse(isoX, isoY - 5, 10, 10);
                break;
        }

        graphics.setDepth(isoY + 50); // Siempre por encima de los tiles y unidades si necesario

        this.obstacles.push({
            graphics,
            gridX,
            gridY,
            type
        });
    }

    /**
     * Genera obstáculos aleatorios evitando ciertas posiciones
     */
    generateRandomObstacles(count: number, excludePositions: Array<{ x: number; y: number }> = []): Array<{ x: number; y: number; type: string }> {
        const obstacles = [];
        let attempts = 0;
        const maxAttempts = count * 10;

        while (obstacles.length < count && attempts < maxAttempts) {
            const x = Math.floor(Math.random() * this.gridWidth);
            const y = Math.floor(Math.random() * this.gridHeight);

            // Evitar posiciones excluidas
            const isExcluded = excludePositions.some(pos => pos.x === x && pos.y === y);

            // Evitar bordes
            const isEdge = x === 0 || y === 0 || x === this.gridWidth - 1 || y === this.gridHeight - 1;

            // Evitar duplicados
            const isDuplicate = obstacles.some(o => o.x === x && o.y === y);

            if (!isExcluded && !isEdge && !isDuplicate) {
                let type = 'rock';

                if (this.zoneConfig && this.zoneConfig.obstacles && this.zoneConfig.obstacles.length > 0) {
                    // Pick random obstacle from zone config
                    const idx = Math.floor(Math.random() * this.zoneConfig.obstacles.length);
                    type = this.zoneConfig.obstacles[idx];
                } else {
                    type = Math.random() > 0.5 ? 'rock' : 'tree';
                }

                obstacles.push({ x, y, type });
            }

            attempts++;
        }

        this.addObstacles(obstacles);
        return obstacles;
    }

    /**
     * Resalta un tile (hover o selección)
     */
    highlightTile(gridX: number, gridY: number, color: number = 0xffff00): any {
        const { x: isoX, y: isoY } = this.cartesianToIsometric(gridX, gridY);

        const highlight = this.scene.add.graphics();
        highlight.lineStyle(2, color, 1);

        highlight.beginPath();
        highlight.moveTo(isoX, isoY - this.tileHeight / 2);
        highlight.lineTo(isoX + this.tileWidth / 2, isoY);
        highlight.lineTo(isoX, isoY + this.tileHeight / 2);
        highlight.lineTo(isoX - this.tileWidth / 2, isoY);
        highlight.closePath();
        highlight.strokePath();

        highlight.setDepth(1000);

        return highlight;
    }

    /**
     * Obtiene posiciones vacías aleatorias para spawn
     */
    getEmptyPositions(count: number, excludePositions: Array<{ x: number; y: number }> = []): Array<{ x: number; y: number }> {
        const positions = [];
        let attempts = 0;
        const maxAttempts = count * 20;

        while (positions.length < count && attempts < maxAttempts) {
            const x = Math.floor(Math.random() * this.gridWidth);
            const y = Math.floor(Math.random() * this.gridHeight);

            if (this.isWalkable(x, y)) {
                const isExcluded = excludePositions.some(pos => pos.x === x && pos.y === y);
                const isDuplicate = positions.some(pos => pos.x === x && pos.y === y);

                if (!isExcluded && !isDuplicate) {
                    positions.push({ x, y });
                }
            }

            attempts++;
        }

        return positions;
    }

    /**
     * Limpia los recursos del mapa
     */
    destroy(): void {
        if (this.tileBatchGraphics) {
            this.tileBatchGraphics.destroy();
            this.tileBatchGraphics = null;
        }

        if (this.tilesContainer) {
            this.tilesContainer.destroy();
        }

        // Destruir gráficos de obstáculos
        for (const obs of this.obstacles) {
            if (obs.graphics) obs.graphics.destroy();
        }

        // Destruir graficos de tiles si quedaron huerfanos (aunque están en container)
        for (const tile of this.tiles) {
            if (tile.graphics) tile.graphics.destroy();
        }

        this.tiles = [];
        this.obstacles = [];
        this.walkableMatrix = [];
    }
}
