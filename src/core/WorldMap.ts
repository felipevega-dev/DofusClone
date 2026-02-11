/**
 * WorldMap.ts - Sistema de múltiples mapas con transiciones
 * Gestiona la matriz de mapas y el cambio entre zonas
 */

export class WorldMap {
    scene: any;
    currentX: number;
    currentY: number;
    worldWidth: number;
    worldHeight: number;
    zoneConfigs: Record<string, any>;
    miniMapContainer: any;
    miniMapCells: Array<{ cell: any; marker: any; x: number; y: number }>;
    fullMapContainer: any;
    isFullMapVisible: boolean;

    constructor(scene: any) {
        this.scene = scene;

        // Posición actual en la matriz de mapas
        this.currentX = 0;
        this.currentY = 0;

        // Tamaño de la matriz de mapas (mundo 3x3)
        this.worldWidth = 3;
        this.worldHeight = 3;

        // Configuración de cada zona
        this.zoneConfigs = this.generateZoneConfigs();

        // Mini-mapa
        this.miniMapContainer = null;
        this.miniMapCells = [];

        // Mapa completo (pantalla completa)
        this.fullMapContainer = null;
        this.isFullMapVisible = false;
    }

    /**
     * Genera configuraciones para cada zona del mundo
     */
    generateZoneConfigs(): Record<string, any> {
        const zones: Record<string, any> = {};

        // Zone Types Configuration
        const zoneTypes: Record<string, any> = {
            'Pradera': {
                name: 'Pradera',
                obstacleCount: 4,
                enemies: ['goblin', 'slime'],
                tileColors: { main: 0x4a6b4a, alt: 0x3d5a3d, stroke: 0x2d4a2d },
                cliffColors: { dark: 0x4a4a5a, light: 0x5a5a6a },
                background: { top: 0x87CEEB, bottom: 0xE0F7FA }, // Sky blue
                obstacles: ['rock', 'tree', 'bush', 'flower'],
                decorationDensity: 0.3 // Probability of small decorations
            },
            'Bosque': {
                name: 'Bosque',
                obstacleCount: 8, // Reduced from 10
                enemies: ['wolf', 'skeleton', 'kobold'],
                tileColors: { main: 0x2d4a2d, alt: 0x223822, stroke: 0x1a2e1a },
                cliffColors: { dark: 0x3a3a2a, light: 0x4a4a3a },
                background: { top: 0x2E8B57, bottom: 0x90EE90 }, // Forest Green
                obstacles: ['pine_tree', 'tree', 'stump', 'rock'],
                decorationDensity: 0.5
            },
            'Ruinas': {
                name: 'Ruinas',
                obstacleCount: 5,
                enemies: ['skeleton', 'orc'],
                tileColors: { main: 0x5a5a6a, alt: 0x4a4a5a, stroke: 0x3a3a4a },
                cliffColors: { dark: 0x2a2a3a, light: 0x3a3a4a },
                background: { top: 0x708090, bottom: 0xB0C4DE }, // Slate Grey
                obstacles: ['ruin_pillar', 'rubble', 'dead_tree'],
                decorationDensity: 0.2
            },
            'Montaña': {
                name: 'Montaña',
                obstacleCount: 8, // Reduced from 12
                enemies: ['orc', 'goblin'],
                tileColors: { main: 0x6a5a4a, alt: 0x5a4a3a, stroke: 0x4a3a2a },
                cliffColors: { dark: 0x3a2a1a, light: 0x4a3a2a },
                background: { top: 0xA9A9A9, bottom: 0xD3D3D3 }, // Grey
                obstacles: ['rock_large', 'rock', 'pine_tree'],
                decorationDensity: 0.1
            },
            'Pantano': {
                name: 'Pantano',
                obstacleCount: 6,
                enemies: ['slime', 'skeleton'],
                tileColors: { main: 0x3a4a3a, alt: 0x2a3a2a, stroke: 0x1a2e1a },
                cliffColors: { dark: 0x1a2a1a, light: 0x2a3a2a },
                background: { top: 0x2F4F4F, bottom: 0x556B2F }, // Dark Slate Grey
                obstacles: ['dead_tree', 'water_pool', 'rock'],
                decorationDensity: 0.4
            }
        };

        const mapLayout = [
            ['Montaña', 'Montaña', 'Bosque'],
            ['Ruinas', 'Pradera', 'Pradera'],
            ['Ruinas', 'Pantano', 'Pantano']
        ];

        for (let y = 0; y < this.worldHeight; y++) {
            for (let x = 0; x < this.worldWidth; x++) {
                const typeName = mapLayout[y][x];
                const type = zoneTypes[typeName];

                zones[`${x},${y}`] = {
                    x, y,
                    type: typeName,
                    name: `${type.name} [${x},${y}]`,
                    obstacleCount: type.obstacleCount,
                    enemyTypes: type.enemies,
                    enemyGroupCount: 2 + Math.floor(Math.random() * 2),
                    config: type // Pass full config
                };
            }
        }

        return zones;
    }

    /**
     * Obtiene la configuración de la zona actual
     */
    getCurrentZone(): any {
        return this.zoneConfigs[`${this.currentX},${this.currentY}`];
    }

    /**
     * Verifica si hay una zona en la dirección dada
     */
    canMoveTo(direction: string): boolean {
        switch (direction) {
            case 'north': return this.currentY > 0;
            case 'south': return this.currentY < this.worldHeight - 1;
            case 'west': return this.currentX > 0;
            case 'east': return this.currentX < this.worldWidth - 1;
            default: return false;
        }
    }

    /**
     * Cambia a una zona adyacente
     */
    moveToZone(direction: string): any | null {
        if (!this.canMoveTo(direction)) return null;

        switch (direction) {
            case 'north': this.currentY--; break;
            case 'south': this.currentY++; break;
            case 'west': this.currentX--; break;
            case 'east': this.currentX++; break;
        }

        this.updateMiniMap();
        return this.getCurrentZone();
    }

    /**
     * Crea el mini-mapa
     */
    createMiniMap(x: number, y: number): void {
        this.miniMapContainer = this.scene.add.container(x, y);
        this.miniMapContainer.setDepth(2000);
        this.miniMapContainer.setScrollFactor(0);

        const cellSize = 18;
        const padding = 2;
        const totalWidth = this.worldWidth * (cellSize + padding) + padding;
        const totalHeight = this.worldHeight * (cellSize + padding) + padding;

        // Fondo
        const bg = this.scene.add.graphics();
        bg.fillStyle(0x000000, 0.7);
        bg.fillRoundedRect(0, 0, totalWidth + 10, totalHeight + 25, 6);
        bg.lineStyle(1, 0x666666, 1);
        bg.strokeRoundedRect(0, 0, totalWidth + 10, totalHeight + 25, 6);
        this.miniMapContainer.add(bg);

        // Título
        const title = this.scene.add.text(5, 3, '🗺️ MAPA', {
            fontSize: '8px',
            color: '#888888'
        });
        this.miniMapContainer.add(title);

        // Celdas
        this.miniMapCells = [];

        for (let mapY = 0; mapY < this.worldHeight; mapY++) {
            for (let mapX = 0; mapX < this.worldWidth; mapX++) {
                const cellX = 5 + mapX * (cellSize + padding);
                const cellY = 18 + mapY * (cellSize + padding);

                const zone = this.zoneConfigs[`${mapX},${mapY}`];
                const isCurrent = mapX === this.currentX && mapY === this.currentY;

                const cell = this.scene.add.graphics();
                // Usar color principal de la configuración de la zona
                const color = zone.config ? zone.config.tileColors.main : 0x00ff00;
                cell.fillStyle(color, isCurrent ? 1 : 0.4);
                cell.fillRect(cellX, cellY, cellSize, cellSize);

                if (isCurrent) {
                    cell.lineStyle(2, 0xffcc00, 1);
                    cell.strokeRect(cellX, cellY, cellSize, cellSize);

                    // Indicador de posición
                    const marker = this.scene.add.text(cellX + cellSize / 2, cellY + cellSize / 2, '●', {
                        fontSize: '10px',
                        color: '#ffcc00'
                    }).setOrigin(0.5);
                    this.miniMapContainer.add(marker);
                    this.miniMapCells.push({ cell, marker, x: mapX, y: mapY });
                } else {
                    this.miniMapCells.push({ cell, marker: null, x: mapX, y: mapY });
                }

                this.miniMapContainer.add(cell);
            }
        }
    }

    /**
     * Actualiza el mini-mapa
     */
    updateMiniMap(): void {
        if (!this.miniMapContainer) return;

        // Limpiar y recrear
        this.miniMapContainer.removeAll(true);
        this.createMiniMap(this.miniMapContainer.x, this.miniMapContainer.y);
    }

    /**
     * Obtiene el punto de entrada según la dirección de llegada
     */
    getEntryPoint(fromDirection: string, gridWidth: number, gridHeight: number): { x: number; y: number } {
        switch (fromDirection) {
            case 'north': // Llegamos desde el norte, entramos por arriba
                return { x: Math.floor(gridWidth / 2), y: 0 };
            case 'south': // Llegamos desde el sur, entramos por abajo
                return { x: Math.floor(gridWidth / 2), y: gridHeight - 1 };
            case 'west': // Llegamos desde el oeste, entramos por la izquierda
                return { x: 0, y: Math.floor(gridHeight / 2) };
            case 'east': // Llegamos desde el este, entramos por la derecha
                return { x: gridWidth - 1, y: Math.floor(gridHeight / 2) };
            default:
                return { x: Math.floor(gridWidth / 2), y: Math.floor(gridHeight / 2) };
        }
    }

    /**
     * Verifica si una posición está en el borde del mapa
     */
    checkMapEdge(gridX: number, gridY: number, gridWidth: number, gridHeight: number): string | null {
        if (gridY === 0 && this.canMoveTo('north')) return 'north';
        if (gridY === gridHeight - 1 && this.canMoveTo('south')) return 'south';
        if (gridX === 0 && this.canMoveTo('west')) return 'west';
        if (gridX === gridWidth - 1 && this.canMoveTo('east')) return 'east';
        return null;
    }

    /**
     * Crea el mapa completo (overlay)
     */
    createFullMap(): void {
        if (this.fullMapContainer) {
            this.fullMapContainer.destroy();
        }

        const width = this.scene.scale.width;
        const height = this.scene.scale.height;

        this.fullMapContainer = this.scene.add.container(0, 0);
        this.fullMapContainer.setDepth(3000); // Muy por encima de todo
        this.fullMapContainer.setScrollFactor(0);
        this.fullMapContainer.setVisible(false);

        // Fondo oscuro semitransparente
        const bg = this.scene.add.graphics();
        bg.fillStyle(0x000000, 0.85);
        bg.fillRect(0, 0, width, height);
        this.fullMapContainer.add(bg);

        // Título
        const title = this.scene.add.text(width / 2, 50, 'MUNDO DE JUEGO', {
            fontSize: '32px',
            fontStyle: 'bold',
            color: '#ffcc00',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.fullMapContainer.add(title);

        // Grid de zonas
        const cellSize = 120;
        const padding = 10;
        const gridWidth = this.worldWidth * (cellSize + padding) - padding;
        const gridHeight = this.worldHeight * (cellSize + padding) - padding;

        const startX = (width - gridWidth) / 2;
        const startY = (height - gridHeight) / 2;

        for (let mapY = 0; mapY < this.worldHeight; mapY++) {
            for (let mapX = 0; mapX < this.worldWidth; mapX++) {
                const cellX = startX + mapX * (cellSize + padding);
                const cellY = startY + mapY * (cellSize + padding);

                const zone = this.zoneConfigs[`${mapX},${mapY}`];
                const isCurrent = mapX === this.currentX && mapY === this.currentY;

                // Celda de zona
                const cell = this.scene.add.graphics();

                // Color base según tipo de terreno
                const color = zone.config ? zone.config.tileColors.main : 0x00ff00;
                cell.fillStyle(color, 1);
                cell.fillRoundedRect(cellX, cellY, cellSize, cellSize, 8);

                // Borde (destacado si es actual)
                if (isCurrent) {
                    cell.lineStyle(4, 0xffcc00, 1);
                    // Efecto de brillo para la actual
                    this.scene.tweens.add({
                        targets: cell,
                        alpha: 0.7,
                        duration: 800,
                        yoyo: true,
                        repeat: -1
                    });
                } else {
                    cell.lineStyle(2, 0x555555, 1);
                    cell.alpha = 0.8;
                }

                cell.strokeRoundedRect(cellX, cellY, cellSize, cellSize, 8);
                this.fullMapContainer.add(cell);

                // Nombre de la zona
                const zoneName = this.scene.add.text(cellX + cellSize / 2, cellY + cellSize / 3, zone.name.split(' ')[0], {
                    fontSize: '16px',
                    fontStyle: 'bold',
                    color: '#ffffff',
                    stroke: '#000000',
                    strokeThickness: 3,
                    align: 'center',
                    wordWrap: { width: cellSize - 10 }
                }).setOrigin(0.5);
                this.fullMapContainer.add(zoneName);

                // Coordenadas
                const coords = this.scene.add.text(cellX + cellSize / 2, cellY + cellSize - 20, `[${mapX},${mapY}]`, {
                    fontSize: '12px',
                    color: '#aaaaaa'
                }).setOrigin(0.5);
                this.fullMapContainer.add(coords);

                // Icono de jugador si está aquí
                if (isCurrent) {
                    const playerIcon = this.scene.add.text(cellX + cellSize / 2, cellY + cellSize / 2, '👤', {
                        fontSize: '24px'
                    }).setOrigin(0.5);
                    this.fullMapContainer.add(playerIcon);

                    const hereText = this.scene.add.text(cellX + cellSize / 2, cellY - 20, 'ESTÁS AQUÍ', {
                        fontSize: '14px',
                        color: '#ffcc00',
                        fontStyle: 'bold'
                    }).setOrigin(0.5);
                    this.fullMapContainer.add(hereText);
                }
            }
        }

        // Instrucción para cerrar
        const closeText = this.scene.add.text(width / 2, height - 50, 'Presiona M o ESC para cerrar', {
            fontSize: '18px',
            color: '#ffffff'
        }).setOrigin(0.5);
        this.fullMapContainer.add(closeText);
    }

    showFullMap(): void {
        if (!this.fullMapContainer) {
            this.createFullMap();
        } else {
            // Recrear para actualizar posición del jugador
            this.createFullMap();
        }

        this.fullMapContainer.setVisible(true);
        this.isFullMapVisible = true;
    }

    hideFullMap(): void {
        if (this.fullMapContainer) {
            this.fullMapContainer.setVisible(false);
        }
        this.isFullMapVisible = false;
    }

    toggleFullMap(): void {
        if (this.isFullMapVisible) {
            this.hideFullMap();
        } else {
            this.showFullMap();
        }
    }

    showZoneName(): void {
        const zone = this.getCurrentZone();

        const text = this.scene.add.text(400, 80, zone.name, {
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(1500).setAlpha(0);

        // Fade in
        this.scene.tweens.add({
            targets: text,
            alpha: 1,
            duration: 500,
            onComplete: () => {
                // Mantener y fade out
                this.scene.time.delayedCall(1500, () => {
                    this.scene.tweens.add({
                        targets: text,
                        alpha: 0,
                        duration: 500,
                        onComplete: () => text.destroy()
                    });
                });
            }
        });
    }
}
