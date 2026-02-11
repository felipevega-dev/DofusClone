/**
 * Pathfinding.ts - Implementación de A* para movimiento en grilla
 * Permite movimiento en 8 direcciones (incluye diagonales)
 */

import type { GridPosition } from '../types/index.js';

/** Nodo interno para el algoritmo A* */
interface AStarNode {
    x: number;
    y: number;
    f: number;
}

    /** Dirección de movimiento */
interface Direction {
    x: number;
    y: number;
}

/** Celda alcanzable con su distancia */
export interface ReachableCell {
    x: number;
    y: number;
    distance: number;
}

/** Interfaz mínima del mapa isométrico requerida por el pathfinding */
interface IsometricMapLike {
    isInBounds(x: number, y: number): boolean;
    isWalkable(x: number, y: number): boolean;
}

interface PathfindingOptions {
    allowDiagonal?: boolean;
    blocked?: Set<string>;
}

export class Pathfinding {
    private map: IsometricMapLike;

    constructor(isometricMap: IsometricMapLike) {
        this.map = isometricMap;
    }

    /**
     * Encuentra el camino más corto entre dos puntos usando A*
     * @param {number} startX - X inicial en la grilla
     * @param {number} startY - Y inicial en la grilla
     * @param {number} endX - X destino en la grilla
     * @param {number} endY - Y destino en la grilla
     * @returns {GridPosition[] | null} Array de {x, y} representando el camino, o null si no hay camino
     */
    findPath(startX: number, startY: number, endX: number, endY: number, options: PathfindingOptions = {}): GridPosition[] | null {
        const allowDiagonal = options.allowDiagonal !== false;
        const blocked = options.blocked;

        const isBlocked = (x: number, y: number): boolean => {
            if (!blocked) return false;
            return blocked.has(`${x},${y}`);
        };

        // Verificar que inicio y fin sean válidos
        if (!this.map.isInBounds(startX, startY) || !this.map.isInBounds(endX, endY)) {
            console.log('[Pathfinding] Posición fuera de límites');
            return null;
        }

        if (!this.map.isWalkable(endX, endY)) {
            console.log('[Pathfinding] Destino no caminable');
            return null;
        }

        // Si ya estamos en el destino
        if (startX === endX && startY === endY) {
            return [];
        }

        // Direcciones en 4 u 8 sentidos según configuración
        const directions: Direction[] = allowDiagonal
            ? [
                { x: 0, y: -1 },  // Arriba
                { x: 0, y: 1 },   // Abajo
                { x: -1, y: 0 },  // Izquierda
                { x: 1, y: 0 },   // Derecha
                { x: -1, y: -1 }, // Arriba izquierda
                { x: 1, y: -1 },  // Arriba derecha
                { x: -1, y: 1 },  // Abajo izquierda
                { x: 1, y: 1 }    // Abajo derecha
            ]
            : [
                { x: 0, y: -1 },
                { x: 0, y: 1 },
                { x: -1, y: 0 },
                { x: 1, y: 0 }
            ];

        // Estructuras para A*
        const openSet: AStarNode[] = [];
        const closedSet = new Set<string>();
        const cameFrom = new Map<string, GridPosition>();
        const gScore = new Map<string, number>();
        const fScore = new Map<string, number>();

        // Helper para crear key única de posición
        const posKey = (x: number, y: number): string => `${x},${y}`;

        // Heurística: Distancia Chebyshev (adecuada para 8 direcciones con costo uniforme)
        const heuristic = (x1: number, y1: number, x2: number, y2: number): number => {
            return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2));
        };

        // Inicializar nodo de inicio
        const startKey = posKey(startX, startY);
        gScore.set(startKey, 0);
        fScore.set(startKey, heuristic(startX, startY, endX, endY));
        openSet.push({ x: startX, y: startY, f: fScore.get(startKey)! });

        while (openSet.length > 0) {
            // Ordenar por fScore y tomar el menor
            openSet.sort((a, b) => a.f - b.f);
            const current = openSet.shift()!;
            const currentKey = posKey(current.x, current.y);

            // ¿Llegamos al destino?
            if (current.x === endX && current.y === endY) {
                return this.reconstructPath(cameFrom, current);
            }

            closedSet.add(currentKey);

            // Explorar vecinos ortogonales
            for (const dir of directions) {
                const neighborX = current.x + dir.x;
                const neighborY = current.y + dir.y;
                const neighborKey = posKey(neighborX, neighborY);

                // Saltar si ya procesado o no válido
                if (closedSet.has(neighborKey)) continue;
                if (!this.map.isWalkable(neighborX, neighborY)) continue;
                if (isBlocked(neighborX, neighborY)) continue;

                // Evitar cortar esquinas en diagonales
                const isDiagonal = dir.x !== 0 && dir.y !== 0;
                if (isDiagonal) {
                    const side1Walkable = this.map.isWalkable(current.x + dir.x, current.y);
                    const side2Walkable = this.map.isWalkable(current.x, current.y + dir.y);
                    if (!side1Walkable || !side2Walkable) continue;
                }

                // Calcular nuevo gScore
                const tentativeG = gScore.get(currentKey)! + 1;

                // ¿Es mejor camino?
                if (!gScore.has(neighborKey) || tentativeG < gScore.get(neighborKey)!) {
                    cameFrom.set(neighborKey, current);
                    gScore.set(neighborKey, tentativeG);
                    const f = tentativeG + heuristic(neighborX, neighborY, endX, endY);
                    fScore.set(neighborKey, f);

                    // Añadir a openSet si no está
                    if (!openSet.find(n => n.x === neighborX && n.y === neighborY)) {
                        openSet.push({ x: neighborX, y: neighborY, f });
                    }
                }
            }
        }

        // No se encontró camino
        console.log('[Pathfinding] No se encontró camino');
        return null;
    }

    /**
     * Reconstruye el camino desde el mapa cameFrom
     */
    private reconstructPath(cameFrom: Map<string, GridPosition>, current: GridPosition): GridPosition[] {
        const path: GridPosition[] = [{ x: current.x, y: current.y }];
        let key = `${current.x},${current.y}`;

        while (cameFrom.has(key)) {
            const prev = cameFrom.get(key)!;
            path.unshift({ x: prev.x, y: prev.y });
            key = `${prev.x},${prev.y}`;
        }

        // Remover el punto de inicio (el jugador ya está ahí)
        path.shift();

        // console.log(`[Pathfinding] Camino encontrado: ${path.length} pasos`);
        return path;
    }

    /**
     * Obtiene todas las celdas alcanzables desde una posición con N pasos
     * Útil para mostrar rango de movimiento en combate
     * @param {number} startX - Posición X inicial
     * @param {number} startY - Posición Y inicial
     * @param {number} maxSteps - Número máximo de pasos (PM)
     * @returns {ReachableCell[]} Array de {x, y, distance} celdas alcanzables
     */
    getReachableCells(startX: number, startY: number, maxSteps: number, options: PathfindingOptions = {}): ReachableCell[] {
        const allowDiagonal = options.allowDiagonal !== false;
        const blocked = options.blocked;

        const isBlocked = (x: number, y: number): boolean => {
            if (!blocked) return false;
            return blocked.has(`${x},${y}`);
        };

        const reachable: ReachableCell[] = [];
        const visited = new Set<string>();
        const queue: ReachableCell[] = [{ x: startX, y: startY, distance: 0 }];

        const directions: Direction[] = allowDiagonal
            ? [
                { x: 0, y: -1 },
                { x: 0, y: 1 },
                { x: -1, y: 0 },
                { x: 1, y: 0 },
                { x: -1, y: -1 },
                { x: 1, y: -1 },
                { x: -1, y: 1 },
                { x: 1, y: 1 }
            ]
            : [
                { x: 0, y: -1 },
                { x: 0, y: 1 },
                { x: -1, y: 0 },
                { x: 1, y: 0 }
            ];

        while (queue.length > 0) {
            const current = queue.shift()!;
            const key = `${current.x},${current.y}`;

            if (visited.has(key)) continue;
            visited.add(key);

            // Añadir a alcanzables (excepto la posición inicial)
            if (current.distance > 0) {
                reachable.push(current);
            }

            // Si llegamos al máximo de pasos, no explorar más
            if (current.distance >= maxSteps) continue;

            // Explorar vecinos
            for (const dir of directions) {
                const nx = current.x + dir.x;
                const ny = current.y + dir.y;

                const isDiagonal = dir.x !== 0 && dir.y !== 0;
                if (isDiagonal) {
                    const side1Walkable = this.map.isWalkable(current.x + dir.x, current.y);
                    const side2Walkable = this.map.isWalkable(current.x, current.y + dir.y);
                    if (!side1Walkable || !side2Walkable) continue;
                }

                if (this.map.isWalkable(nx, ny) && !isBlocked(nx, ny) && !visited.has(`${nx},${ny}`)) {
                    queue.push({ x: nx, y: ny, distance: current.distance + 1 });
                }
            }
        }

        return reachable;
    }
}
