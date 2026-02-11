import Phaser from 'phaser';
import { IsometricMap } from '../core/IsometricMap.js';
import { WorldMap } from '../core/WorldMap.js';
import { Pathfinding } from '../utils/Pathfinding.js';
import { TurnManager } from '../managers/TurnManager.js';
import { AudioManager } from '../managers/AudioManager.js';
import { SpellManager } from '../core/Spell.js';
import { Timeline } from '../ui/Timeline.js';
import { StatsPanel } from '../ui/StatsPanel.js';
import { SpellBook } from '../ui/SpellBook.js';
import { DialogueSystem } from '../systems/DialogueSystem.js';
import { ShopSystem } from '../systems/ShopSystem.js';
import { Summon } from '../entities/Summon.js';
import { LevelSystem, calculateCombatRewards } from '../systems/LevelSystem.js';
import { GameState, gameData } from '../core/GameState.js';
import { firebaseService } from '../services/FirebaseService.js';

// Component imports
import {
    BackgroundManager,
    PortalSystem,
    CameraController,
    CombatController,
    EntityManager,
    InputController,
    CombatResultsManager
} from '../components/index.js';


export class WorldScene extends Phaser.Scene {
    [key: string]: any;

    constructor() {
        super({ key: 'WorldScene' });

        // Inicializar a null para evitar problemas, pero la inicialización real va en create/init
        this.resetState();
    }

    preload() {
        this.load.image('icon_map_transition', 'src/assets/img/icons/UI/cambiarmapa.png');

        // Preload Ouch Animation Images
        for (let i = 1; i <= 12; i++) {
            this.load.image(`player_ouch_${i}`, `src/assets/img/razes/mage/ouch/${i}.png`);
        }
    }

    resetState() {
        this.map = null;
        this.worldMap = null;
        this.explorationMapData = null;
        this.isContinuousWorld = true;
        this.continuousWorldSize = 36;
        this.continuousWorldSeed = 1337;
        this.continuousWorldConfig = null;
        this.continuousWorldDensityScale = 0.7;
        this.explorationSpawn = null;

        // Entidades
        this.player = null;
        this.enemyGroups = [];
        this.enemies = [];
        this.summons = [];
        this.defeatedEnemies = [];
        this.entities = [];

        // Sistemas
        this.pathfinding = null;
        this.turnManager = null;
        this.spellManager = null;
        this.audioManager = null;
        this.levelSystem = null;

        // UI
        this.timeline = null;
        this.statsPanel = null;
        this.spellBook = null;
        this.dialogueSystem = null;
        this.shopSystem = null;

        // NPCs
        this.npcs = [];

        // Estado
        this.playerSpells = [];
        this.explorationPlayerPos = null;

        // Components (will be initialized in create())
        this.backgroundManager = null;
        this.portalSystem = null;
        this.cameraController = null;
        this.combatController = null;
        this.entityManager = null;
        this.inputController = null;
        this.combatResultsManager = null;
    }

    create() {
        console.log('[WorldScene] Inicializando...');

        // Create Ouch Animation
        if (!this.anims.exists('player_ouch')) {
            this.anims.create({
                key: 'player_ouch',
                frames: Array.from({ length: 12 }, (_, i) => ({ key: `player_ouch_${i + 1}` })),
                frameRate: 12,
                repeat: 0
            });
        }

        // IMPORTANTE: Resetear todo el estado al iniciar la escena
        this.resetState();

        // Sistema de mundo
        this.worldMap = new WorldMap(this);
        if (this.isContinuousWorld) {
            this.worldMap.currentX = 1;
            this.worldMap.currentY = 1;
        }

        // Initialize Components
        this.backgroundManager = new BackgroundManager(this);
        this.cameraController = new CameraController(this);
        this.portalSystem = new PortalSystem(this);
        this.combatController = new CombatController(this);
        this.entityManager = new EntityManager(this);
        this.inputController = new InputController(this);
        this.combatResultsManager = new CombatResultsManager(this);

        // Background
        const currentZone = this.worldMap.getCurrentZone();
        const bgConfig = currentZone.config ? currentZone.config.background : { top: 0x87CEEB, bottom: 0xE0F7FA };
        this.backgroundManager.init(bgConfig);

        // Mapa de exploracion
        this.createExplorationMap();

        // Jugador
        const spawn = this.getExplorationSpawn();
        this.player = this.entityManager.createPlayer(spawn);
        this.enableExplorationCameraFollow();

        // Sistemas
        this.pathfinding = new Pathfinding(this.map);
        this.levelSystem = new LevelSystem(this);
        this.turnManager = new TurnManager(this);
        this.spellManager = new SpellManager(this, this.map);
        this.audioManager = new AudioManager(this);
        this.audioManager.init();

        // Reproducir música de exploración por defecto
        this.audioManager.playMusic('exploration');

        // Sistemas de interacción
        this.dialogueSystem = new DialogueSystem(this);
        this.dialogueSystem.create();
        this.shopSystem = new ShopSystem(this);
        this.shopSystem.create();

        // Grupos de enemigos y NPCs
        if (!this.isContinuousWorld) {
            this.enemyGroups = this.entityManager.spawnEnemyGroupsForZone(currentZone, this.map);
            this.npcs = this.entityManager.spawnNPCsForZone(this.worldMap.currentX, this.worldMap.currentY, this.map);
        }

        // Entidades
        this.entities = [this.player];

        // UI
        this.createUI();

        // Inicializar playerSpells con los hechizos equipados
        if (this.spellBook) {
            this.playerSpells = this.spellBook.getEquippedSpells();
        } else {
            // Fallback si spellBook no está listo aún (aunque createUI lo crea)
            this.playerSpells = [];
        }

        // Input
        this.inputController.setupInput();

        // GameHUD (Overlay UI)
        this.scene.launch('GameHUD', { worldScene: this });
        this.scene.moveAbove('WorldScene', 'GameHUD');

        const hudScene = this.scene.get('GameHUD') as Phaser.Scene | null;
        if (hudScene) {
            if (hudScene.sys.isActive()) {
                this.createHUD();
            } else {
                hudScene.events.once(Phaser.Scenes.Events.CREATE, () => this.createHUD());
            }
        }

        // CombatUI
        this.scene.launch('CombatUI', { worldScene: this });
        this.scene.moveAbove('GameHUD', 'CombatUI'); // Combat UI on top

        // Mini-mapa (Bottom-Right)
        if (!this.isContinuousWorld) {
            this.worldMap.createMiniMap(this.scale.width - 85, this.scale.height - 85);
            this.worldMap.showZoneName();
        }

        // Eventos
        this.setupEvents();

        // Resize event
        this.scale.on('resize', this.handleResize, this);

        // Configuracion de camara
        if (!this.isContinuousWorld) {
            this.cameraController.centerCameraOnMap();
        }

        // Textos de estado
        this.stateText = this.add.text(this.scale.width / 2, 80, '', {
            fontSize: '32px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setScrollFactor(0).setDepth(2000);

        // Setup player XP listener
        this.events.on('player-xp-changed', async (data) => {
            if (this.player.characterId) {
                await firebaseService.updateCharacterXP(
                    this.player.characterId,
                    this.player.xp,
                    this.player.stats.level,
                    this.player.spellIds,
                    this.player.spellPoints,
                    this.player.spellLevels
                );
                console.log('[WorldScene] Progress saved to Firebase');
            }
        });

        console.log('[WorldScene] Listo');

        // Escuchar evento shutdown
        this.events.once('shutdown', this.shutdown, this);
    }

    shutdown() {
        console.log('[WorldScene] Shutting down...');

        // 1. Detener y destruir el audio manager
        if (this.audioManager) {
            this.audioManager.destroy();
            this.audioManager = null;
        }

        // 2. Limpiar escuchas del Scale Manager
        this.scale.off('resize', this.handleResize, this);

        // 3. Limpiar inputs (Teclado y Ratón)
        if (this.input) {
            if (this.input.keyboard) {
                this.input.keyboard.removeAllListeners();
            }
            this.input.removeAllListeners();
        }

        // 4. Limpiar eventos locales de la escena
        this.events.off('panel-opened');
        this.events.off('panel-closed');
        this.events.off('stat-changed');
        this.events.off('player-xp-changed');
        this.events.off('enemy-group-clicked');
        this.events.off('attack-enemy');
        this.events.off('examine-enemy');
        this.events.off('enemy-died');
        this.events.off('summon-created');
        this.events.off('summon-expired');
        this.events.off('summon-died');
        this.events.off('player-level-up');
        this.events.off('spells-changed');
        this.events.off('combat-ended');
        this.events.off('ui-panel-opened');
        this.events.off('ui-panel-closed');
        this.events.off('timeline-update');

        // 5. Destruir managers y sistemas
        if (this.turnManager) {
            this.turnManager.destroy();
            this.turnManager = null;
        }

        if (this.combatController) {
            this.combatController.destroy();
            this.combatController = null;
        }

        if (this.inputController) {
            this.inputController.destroy();
            this.inputController = null;
        }

        if (this.map) {
            this.map.destroy();
            this.map = null;
        }

        // Limpiar referencias
        this.player = null;
        this.worldMap = null;
        this.enemies = [];
        this.summons = [];
        this.entities = [];
        this.pathfinding = null;
        this.levelSystem = null;
        this.spellManager = null;
        this.backgroundManager = null;
        this.portalSystem = null;
        this.cameraController = null;
        this.entityManager = null;
        this.combatResultsManager = null;

        console.log('[WorldScene] Shutdown complete');
    }



    /**
     * Crea el mapa de exploración con portales
     */
    createExplorationMap() {
        const zone = this.worldMap.getCurrentZone();

        // Limpiar anterior
        if (this.map) {
            this.enemyGroups = this.entityManager.clearEnemyGroups(this.enemyGroups);
            this.portalSystem.clearPortals();
        }

        if (this.isContinuousWorld) {
            const worldConfig = this.getContinuousWorldConfig();
            const poiCenters = worldConfig.poiCenters || [];

            this.map = new IsometricMap(this, this.continuousWorldSize, this.continuousWorldSize, {
                tileStyleProvider: worldConfig.tileStyleProvider
            });
            this.map.drawGrid();

            const spawn = this.getExplorationSpawn();
            this.explorationSpawn = spawn;
            const densityScale = this.continuousWorldDensityScale ?? 0.7;
            this.map.generateProceduralObstacles({
                density: 0.05 * densityScale,
                avoidPositions: [spawn, ...poiCenters],
                avoidRadius: 4,
                resolver: worldConfig.obstacleResolver
            });

            this.placePoiFeatures(poiCenters);

            const styleAtSpawn = worldConfig.tileStyleProvider(spawn.x, spawn.y);
            if (styleAtSpawn.background) {
                this.backgroundManager.updateBackground(styleAtSpawn.background);
            }

            this.enemyGroups = this.entityManager.spawnEnemyGroupsAround(spawn, zone, this.map, 10);
            this.npcs = this.entityManager.spawnNPCsAround(spawn, this.map);
        } else {
            // Nuevo mapa
            this.map = new IsometricMap(this, 12, 12, zone.config);
            this.map.drawGrid();

            // Actualizar fondo segun la zona
            if (zone.config && zone.config.background) {
                this.backgroundManager.updateBackground(zone.config.background);
            }

            // Obstaculos
            const excludePositions = [{ x: 6, y: 6 }];
            this.map.generateRandomObstacles(zone.obstacleCount, excludePositions);

            // Crear portales en los bordes
            this.portalSystem.createPortalTiles();
        }

        // Actualizar sistemas
        if (this.pathfinding) {
            this.pathfinding = new Pathfinding(this.map);
        }
        if (this.spellManager) {
            this.spellManager.map = this.map;
        }

        // Re-centrar si ya estamos inicializados
        if (this.cameras && this.cameras.main) {
            if (this.isContinuousWorld) {
                this.enableExplorationCameraFollow();
            } else {
                this.cameraController.centerCameraOnMap();
            }
        }
    }

    placePoiFeatures(poiCenters: Array<{ x: number; y: number; type: 'village' | 'ruins' | 'camp' }>): void {
        if (!this.map || poiCenters.length === 0) return;

        for (const poi of poiCenters) {
            if (poi.type === 'village') {
                const ring = [
                    { x: -2, y: 0, type: 'tree' },
                    { x: 2, y: 0, type: 'tree' },
                    { x: 0, y: -2, type: 'bush' },
                    { x: 0, y: 2, type: 'bush' },
                    { x: -2, y: -2, type: 'tree' },
                    { x: 2, y: 2, type: 'tree' }
                ];

                for (const item of ring) {
                    this.map.clearObstacleAt(poi.x + item.x, poi.y + item.y);
                    this.map.addObstacle(poi.x + item.x, poi.y + item.y, item.type);
                }

                this.map.clearObstacleAt(poi.x - 1, poi.y + 1);
                this.map.addObstacle(poi.x - 1, poi.y + 1, 'rock');
                this.map.clearObstacleAt(poi.x + 1, poi.y - 1);
                this.map.addObstacle(poi.x + 1, poi.y - 1, 'rock');
            }

            if (poi.type === 'ruins') {
                const ruins = [
                    { x: 1, y: -1, type: 'ruin_pillar' },
                    { x: -1, y: 1, type: 'ruin_pillar' },
                    { x: -2, y: 1, type: 'rock' },
                    { x: 2, y: 0, type: 'dead_tree' },
                    { x: -2, y: 0, type: 'rock' }
                ];
                for (const item of ruins) {
                    this.map.clearObstacleAt(poi.x + item.x, poi.y + item.y);
                    this.map.addObstacle(poi.x + item.x, poi.y + item.y, item.type);
                }
            }

            if (poi.type === 'camp') {
                const camp = [
                    { x: -1, y: 0, type: 'rock' },
                    { x: 1, y: 0, type: 'rock' },
                    { x: 0, y: -1, type: 'pine_tree' },
                    { x: 0, y: 1, type: 'pine_tree' },
                    { x: 2, y: 1, type: 'bush' }
                ];
                for (const item of camp) {
                    this.map.clearObstacleAt(poi.x + item.x, poi.y + item.y);
                    this.map.addObstacle(poi.x + item.x, poi.y + item.y, item.type);
                }
            }
        }
    }

    getExplorationSpawn(): { x: number; y: number } {
        if (this.isContinuousWorld && this.map) {
            return this.map.getCenterTile();
        }
        return { x: 6, y: 6 };
    }

    enableExplorationCameraFollow(): void {
        if (!this.isContinuousWorld || !this.player || !this.player.graphics) return;
        const camera = this.cameras.main;
        camera.startFollow(this.player.graphics, true, 0.12, 0.12);
        camera.setZoom(1.5);
    }

    getContinuousWorldConfig(): {
        tileStyleProvider: (gridX: number, gridY: number) => any;
        obstacleResolver: (gridX: number, gridY: number, style: any, rand: number) => string | null;
        poiCenters: Array<{ x: number; y: number; type: 'village' | 'ruins' | 'camp' }>;
    } {
        if (this.continuousWorldConfig) return this.continuousWorldConfig;

        const seed = this.continuousWorldSeed;
        const biomeSize = 10;

        const hash = (x: number, y: number, salt: number = 0): number => {
            let n = x * 374761393 + y * 668265263 + salt * 1013904223 + seed;
            n = (n ^ (n >> 13)) >>> 0;
            n = (n * 1274126177) >>> 0;
            n = (n ^ (n >> 16)) >>> 0;
            return n / 4294967295;
        };

        const worldSize = this.continuousWorldSize;
        const center = Math.floor(worldSize / 2);

        const biomes = [
            {
                name: 'Pradera',
                tileColors: { main: 0x5a7f45, alt: 0x4e703c, stroke: 0x2f3f22, detail: 0x6c8f52 },
                cliffColors: { dark: 0x3b352c, light: 0x4b4236 },
                decorationDensity: 0.35,
                obstacleDensity: 0.08,
                obstacles: ['tree', 'bush', 'flower', 'rock'],
                background: { top: 0x8fc9ff, bottom: 0xdff3ff }
            },
            {
                name: 'Bosque',
                tileColors: { main: 0x2f4b2f, alt: 0x264026, stroke: 0x1b2e1b, detail: 0x3a5f3a },
                cliffColors: { dark: 0x2b2a1f, light: 0x3b3a2a },
                decorationDensity: 0.5,
                obstacleDensity: 0.12,
                obstacles: ['pine_tree', 'tree', 'bush', 'rock'],
                background: { top: 0x4fa37b, bottom: 0x9ed6b1 }
            },
            {
                name: 'Montana',
                tileColors: { main: 0x6c5b4b, alt: 0x5b4b3c, stroke: 0x3d3126, detail: 0x7a6a58 },
                cliffColors: { dark: 0x3b2a1e, light: 0x4b3a2b },
                decorationDensity: 0.18,
                obstacleDensity: 0.1,
                obstacles: ['rock_large', 'rock', 'pine_tree'],
                background: { top: 0xb0b8c4, bottom: 0xd6dce5 }
            },
            {
                name: 'Pantano',
                tileColors: { main: 0x3b4a35, alt: 0x2f3d2a, stroke: 0x202a1e, detail: 0x4b5b44 },
                cliffColors: { dark: 0x1f2a1f, light: 0x2b3a2b },
                decorationDensity: 0.4,
                obstacleDensity: 0.11,
                obstacles: ['dead_tree', 'water_pool', 'rock'],
                background: { top: 0x6b7c6f, bottom: 0xa4b5a6 }
            }
        ];

        const poiCenters: Array<{ x: number; y: number; type: 'village' | 'ruins' | 'camp' }> = [];
        const poiTypes: Array<'village' | 'ruins' | 'camp'> = ['village', 'ruins', 'camp'];

        for (let i = 0; i < poiTypes.length; i++) {
            const baseX = Math.floor(hash(i + 5, seed, 31) * (worldSize - 10)) + 5;
            const baseY = Math.floor(hash(i + 9, seed, 47) * (worldSize - 10)) + 5;
            let x = baseX;
            let y = baseY;

            const tooClose = poiCenters.some(p => Math.abs(p.x - x) + Math.abs(p.y - y) < 10);
            if (tooClose) {
                x = (x + 7) % (worldSize - 6) + 3;
                y = (y + 11) % (worldSize - 6) + 3;
            }

            poiCenters.push({ x, y, type: poiTypes[i] });
        }

        const riverY = (x: number): number => {
            const base = Math.floor(worldSize * 0.35);
            const wobble1 = Math.sin((x + seed) * 0.28) * 4;
            const wobble2 = Math.sin((x + seed * 2) * 0.11) * 2;
            return base + wobble1 + wobble2;
        };

        const bridgeXs = [
            Math.floor(worldSize * 0.3),
            Math.floor(worldSize * 0.65)
        ];

        const bridgePoints = bridgeXs.map(x => ({
            x,
            y: Math.round(riverY(x))
        }));

        const baseRoadPoints = [
            { x: center, y: center },
            bridgePoints[0],
            poiCenters[0],
            bridgePoints[1],
            poiCenters[1],
            poiCenters[2]
        ];

        const clampPoint = (point: { x: number; y: number }) => ({
            x: Math.max(2, Math.min(worldSize - 3, point.x)),
            y: Math.max(2, Math.min(worldSize - 3, point.y))
        });

        const makeWiggle = (a: { x: number; y: number }, b: { x: number; y: number }, salt: number) => {
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const len = Math.hypot(dx, dy) || 1;
            const perpX = -dy / len;
            const perpY = dx / len;
            const offset = (hash(a.x, b.y, salt) - 0.5) * 8;
            const mid = {
                x: Math.round((a.x + b.x) / 2 + perpX * offset),
                y: Math.round((a.y + b.y) / 2 + perpY * offset)
            };
            return clampPoint(mid);
        };

        const roadPoints: Array<{ x: number; y: number }> = [];
        for (let i = 0; i < baseRoadPoints.length - 1; i++) {
            const a = clampPoint(baseRoadPoints[i]);
            const b = clampPoint(baseRoadPoints[i + 1]);
            const mid = makeWiggle(a, b, 61 + i * 7);
            if (i === 0) roadPoints.push(a);
            roadPoints.push(mid, b);
        }

        const roadSegments = roadPoints.slice(0, -1).map((point, index) => ({
            a: point,
            b: roadPoints[index + 1]
        }));

        const distToSegment = (x: number, y: number, ax: number, ay: number, bx: number, by: number): number => {
            const vx = bx - ax;
            const vy = by - ay;
            const wx = x - ax;
            const wy = y - ay;
            const c1 = vx * wx + vy * wy;
            if (c1 <= 0) return Math.hypot(x - ax, y - ay);
            const c2 = vx * vx + vy * vy;
            if (c2 <= c1) return Math.hypot(x - bx, y - by);
            const t = c1 / c2;
            const px = ax + t * vx;
            const py = ay + t * vy;
            return Math.hypot(x - px, y - py);
        };

        const roadDistance = (gridX: number, gridY: number): number => {
            let best = Infinity;
            for (const segment of roadSegments) {
                const dist = distToSegment(gridX, gridY, segment.a.x, segment.a.y, segment.b.x, segment.b.y);
                if (dist < best) best = dist;
            }
            return best;
        };

        const densityScale = this.continuousWorldDensityScale ?? 0.7;

        const tileStyleProvider = (gridX: number, gridY: number) => {
            const bx = Math.floor(gridX / biomeSize);
            const by = Math.floor(gridY / biomeSize);
            const pick = hash(bx, by, 3);
            const biome = biomes[Math.floor(pick * biomes.length)] || biomes[0];
            const jitter = (hash(gridX, gridY, 7) - 0.5) * 0.1;
            const decorationDensity = Math.max(0.05, Math.min(0.6, (biome.decorationDensity + jitter) * densityScale));
            const obstacleDensity = (biome.obstacleDensity ?? 0.08) * densityScale;

            const roadNear = roadDistance(gridX, gridY) <= 1.1;
            const riverCenter = riverY(gridX);
            const riverNear = Math.abs(gridY - riverCenter) <= 1.2;
            const bridgeNear = riverNear && bridgeXs.some(bx => Math.abs(gridX - bx) <= 1.5) && roadNear;

            if (bridgeNear) {
                return {
                    ...biome,
                    decorationDensity: Math.max(0.04, decorationDensity - 0.2),
                    obstacleDensity: Math.max(0.01, obstacleDensity - 0.07),
                    overlay: { type: 'bridge', color: 0x9b7b4b, alpha: 0.85 }
                };
            }

            if (riverNear) {
                return {
                    ...biome,
                    decorationDensity: Math.max(0.04, decorationDensity - 0.15),
                    obstacleDensity: Math.max(0.02, obstacleDensity - 0.06),
                    overlay: { type: 'river', color: 0x4fa3d9, alpha: 0.75 }
                };
            }

            if (roadNear) {
                return {
                    ...biome,
                    decorationDensity: Math.max(0.05, decorationDensity - 0.2),
                    obstacleDensity: Math.max(0.02, obstacleDensity - 0.07),
                    overlay: { type: 'road', color: 0xc6b48a, alpha: 0.7 }
                };
            }

            return {
                ...biome,
                decorationDensity,
                obstacleDensity
            };
        };

        const obstacleResolver = (gridX: number, gridY: number, style: any, rand: number): string | null => {
            if (!style.obstacles || style.obstacles.length === 0) return null;
            if (style.overlay && (style.overlay.type === 'road' || style.overlay.type === 'bridge')) return null;
            if (style.overlay && style.overlay.type === 'river') {
                return rand < 0.08 ? 'water_pool' : null;
            }
            if (rand < 0.02 && style.obstacles.includes('rock_large')) return 'rock_large';
            const idx = Math.floor(hash(gridX, gridY, 13) * style.obstacles.length);
            return style.obstacles[idx];
        };

        this.continuousWorldConfig = { tileStyleProvider, obstacleResolver, poiCenters };
        return this.continuousWorldConfig;
    }



    /**
     * UI
     */
    createUI() {
        this.timeline = new Timeline(this, 350, 20);

        this.statsPanel = new StatsPanel(this);
        this.statsPanel.create(this.player);

        // this.contextMenu = new ContextMenu(this);
        // this.contextMenu.create();

        this.spellText = this.add.text(this.scale.width / 2, this.scale.height - 150, '', {
            fontSize: '20px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5).setDepth(2000).setVisible(false);

        // PauseScene se maneja de forma independiente

        // Inventory movido a GameHUD
    }


    createHUD() {
        // Obsoleto: Manejado por GameHUD
        this.events.emit('update-hud-player', this.player);
        if (this.worldMap) {
            this.events.emit('update-hud-zone', this.worldMap.getCurrentZone().name);
        }
    }

    handleResize(gameSize) {
        const { width, height } = gameSize;

        // Delegate to components
        if (this.cameraController) {
            this.cameraController.handleResize(width, height);
        }

        // Update MiniMap position
        if (this.worldMap && this.worldMap.miniMapContainer) {
            this.worldMap.miniMapContainer.setPosition(width - 85, height - 85);
        }

        // Update state text position
        if (this.stateText) {
            this.stateText.setPosition(width / 2, 80);
        }
    }

    updatePlayerInfo() {
        this.events.emit('update-hud-player', this.player);
    }

    createPlayerHealthBar() {
        this.playerHpBarBg = this.add.graphics();
        this.playerHpBarFill = this.add.graphics();
        this.updatePlayerHealthBar();
    }

    updatePlayerHealthBar() {
        if (!this.playerHpBarBg || !this.playerHpBarFill) return;

        const { x: isoX, y: isoY } = this.map.cartesianToIsometric(this.player.gridX, this.player.gridY);

        this.playerHpBarBg.clear();
        this.playerHpBarBg.fillStyle(0x333333, 0.8);
        this.playerHpBarBg.fillRect(isoX - 15, isoY - 50, 30, 4);
        this.playerHpBarBg.setDepth(this.player.graphics.depth + 1);

        const hpPercent = this.player.stats.hp / this.player.stats.maxHp;
        const color = hpPercent > 0.5 ? 0x44ff44 : (hpPercent > 0.25 ? 0xffaa00 : 0xff4444);

        this.playerHpBarFill.clear();
        this.playerHpBarFill.fillStyle(color, 1);
        this.playerHpBarFill.fillRect(isoX - 15, isoY - 50, 30 * hpPercent, 4);
        this.playerHpBarFill.setDepth(this.player.graphics.depth + 2);
    }

    setupEvents() {
        // Click en grupo (NO auto-mover, solo menú)
        this.events.on('enemy-group-clicked', (data) => {
            if (gameData.currentState === GameState.EXPLORATION) {
                // Emitir evento para GameHUD con coorddendas de pantalla (convertir si es necesario)
                // data.x/y vienen de pointer.x/y (screen) o pointer.worldX/Y?
                // EnemyGroup.onClick pasa pointer.x/y que son SCREEN. GameHUD usa SCREEN. Correcto.
                this.events.emit('show-context-menu', data);
            }
        });

        // Atacar - AHORA el jugador se mueve
        this.events.on('attack-enemy', (data) => {
            this.startCombatApproach(data.target);
        });

        this.events.on('examine-enemy', (data) => {
            this.showEnemyInfo(data.target);
        });

        this.events.on('enemy-died', (enemy) => {
            this.handleEnemyDeath(enemy);
        });

        this.events.on('summon-created', (data) => {
            this.createSummon(data);
        });

        this.events.on('summon-expired', (summon) => {
            this.removeSummon(summon);
        });
        this.events.on('summon-died', (summon) => {
            this.removeSummon(summon);
        });

        this.events.on('player-level-up', () => {
            this.updatePlayerInfo();
            this.audioManager.playEventTone('levelUp');
        });

        this.events.on('stat-changed', async () => {
            this.updatePlayerInfo();
            this.updatePlayerHealthBar();

            // Guardar stats en Firebase
            if (this.player.characterId) {
                await firebaseService.updateCharacterStats(
                    this.player.characterId,
                    this.player.stats
                );
                console.log('[WorldScene] Stats saved to Firebase');
            }
        });

        this.events.on('spells-changed', (spells) => {
            this.playerSpells = spells;
        });

        this.events.on('spell-levels-changed', async (data) => {
            if (this.player.characterId) {
                await firebaseService.updateCharacterXP(
                    this.player.characterId,
                    this.player.xp,
                    this.player.stats.level,
                    this.player.spellIds,
                    this.player.spellPoints,
                    this.player.spellLevels
                );
                console.log('[WorldScene] Spell levels saved to Firebase');
            }
        });

        this.events.on('combat-ended', (data) => {
            this.onCombatEnd(data.result);
        });



        // UI Blocking
        this.events.on('ui-panel-opened', () => {
            this.isInputBlocked = true;
        });
        this.events.on('ui-panel-closed', () => {
            this.isInputBlocked = false;
        });

        this.events.on('timeline-update', (data) => {
            if (this.timeline) {
                this.timeline.updateTurn(data.currentIndex);
            }
        });
    }

    /**
     * Inicia acercamiento para combate (delegado a CombatController)
     */
    startCombatApproach(group) {
        this.combatController.startCombatApproach(group);
    }

    /**
     * Entra a la arena de combate (delegado a CombatController)
     */
    enterCombatArena(group) {
        this.combatController.enterCombatArena(group);
    }

    /**
     * Finish preparation (delegado a CombatController)
     */
    finishPreparation() {
        this.combatController.finishPreparation();
    }

    /**
     * Exit combat arena (delegado a CombatController)
     */
    exitCombatArena(restoreEnemyGroup = false) {
        this.combatController.exitCombatArena(restoreEnemyGroup);
    }

    /**
     * Finish combat (delegado a CombatController)
     */
    finishCombat() {
        this.combatController.finishCombat();
    }

    createSummon(data) {
        const summon = new Summon(this, this.map, data.x, data.y, {
            name: 'Jalató',
            hp: data.hp,
            damage: data.damage,
            pm: data.pm,
            owner: data.owner,
            duration: 3
        });

        this.summons.push(summon);
        this.entities.push(summon);

        if (gameData.currentState === GameState.COMBAT) {
            this.turnManager.turnOrder.push(summon);
            this.timeline.addEntity(summon);
        }
    }

    removeSummon(summon) {
        const idx = this.summons.indexOf(summon);
        if (idx > -1) this.summons.splice(idx, 1);

        const entityIdx = this.entities.indexOf(summon);
        if (entityIdx > -1) this.entities.splice(entityIdx, 1);

        this.turnManager.removeEntity(summon);
        this.timeline.removeEntity(summon);
    }

    showEnemyInfo(group) {
        // Composition ahora es un array de configs
        const composition = group.composition.map(c => c.name).join(', ');

        const text = this.add.text(640, 360,
            `${group.name}\nNivel: ${group.averageLevel}\n\n${composition}`,
            {
                fontSize: '16px',
                color: '#ffffff',
                backgroundColor: '#222222',
                padding: { x: 20, y: 12 },
                align: 'center'
            }
        ).setOrigin(0.5).setDepth(3500);

        this.time.delayedCall(2500, () => text.destroy());
    }

    handleEnemyDeath(enemy) {
        this.entityManager.handleEnemyDeath(enemy);
    }

    onCombatEnd(result) {
        this.combatResultsManager.onCombatEnd(result);
    }

    showRewardsScreen() {
        const rewards = calculateCombatRewards(this.player, this.defeatedEnemies, this.levelSystem);

        this.player.kamas = (this.player.kamas || 0) + rewards.kamas;

        // Usar nuevo método gainExperience que guarda en Firebase automáticamente
        const xpResult = this.player.gainExperience(rewards.xp);
        const levelsGained = xpResult.leveledUp ? (xpResult.newLevel - (this.player.stats.level - 1)) : 0;

        // Añadir drops al inventario
        if (rewards.drops) {
            rewards.drops.forEach(item => {
                this.inventory.addItem(item);
            });
        }

        // Datos para el panel
        const duration = Date.now() - (this.combatStartTime || Date.now());
        const rounds = this.turnManager ? this.turnManager.roundNumber : 1;

        // Lanzar panel de victoria
        this.scene.launch('VictoryPanel', {
            worldScene: this,
            xp: rewards.xp,
            kamas: rewards.kamas,
            drops: rewards.drops,
            enemiesDefeated: rewards.enemiesDefeated,
            duration: duration,
            rounds: rounds,
            levelsGained: levelsGained,
            player: this.player,
            enemies: this.combatParticipants?.enemies || []
        });
    }

    showDefeatScreen() {
        const duration = Date.now() - (this.combatStartTime || Date.now());
        const rounds = this.turnManager ? this.turnManager.roundNumber : 1;

        // Lanzar panel de derrota
        this.scene.launch('DefeatPanel', {
            worldScene: this,
            duration: duration,
            rounds: rounds,
            enemies: this.enemies.map(e => ({ name: e.name, stats: e.stats }))
        });
    }

    handleDefeatReturn() {
        // Restaurar el grupo enemigo que nos derrotó
        this.exitCombatArena(true);

        // Limpiar estado de combate pero NO destruir el grupo
        this.updatePlayerInfo();
        this.defeatedEnemies = [];
        this.enemies = [];
        this.entities = [this.player];
        this.currentCombatGroup = null;
    }

    // Delegated to InputController
    handleClick(screenX, screenY) {
        this.inputController.handleClick(screenX, screenY);
    }

    handleCombatClick(gridX, gridY) {
        this.inputController.handleCombatClick(gridX, gridY);
    }

    async executeEnemyTurn(enemy) {
        await enemy.executeAITurn(this.player, this.pathfinding);
        this.updatePlayerHealthBar();
        this.timeline.updateEntityHP(this.player);

        await this.delay(300);

        if (this.player.stats.hp <= 0) {
            this.turnManager.endCombat('defeat');
            this.timeline.hide();
            return;
        }

        this.turnManager.endTurn();
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    selectSpell(index) {
        if (!this.inputController) return;
        this.inputController.selectSpell(index);
    }

    cancelSpell() {
        if (!this.inputController) return;
        this.inputController.cancelSpell();
    }

    getOccupiedTiles(exclude: any[] = []): Set<string> {
        const excluded = new Set(exclude);
        const occupied = new Set<string>();

        for (const entity of this.entities || []) {
            if (!entity) continue;
            if (excluded.has(entity)) continue;
            occupied.add(`${entity.gridX},${entity.gridY}`);
        }

        return occupied;
    }

    update(time, delta) {
        // Actualizar nubes
        if (this.backgroundManager) {
            this.backgroundManager.updateClouds(delta);
        }

        if (this.player && this.playerHpBarBg) {
            this.updatePlayerHealthBar();
        }

        // Actualizar grupos de enemigos (movimiento aleatorio)
        if (gameData.currentState === GameState.EXPLORATION) {
            for (const group of this.enemyGroups) {
                group.update(time, delta);
            }
        }
    }

    /**
     * Verifica si hay algún panel de UI abierto que deba bloquear el input de mundo
     */
    isUIPanelVisible() {
        const hud = this.scene.get('GameHUD') as any;
        if (!hud) return false;

        return (
            hud.inventory?.isVisible ||
            hud.statsPanel?.isVisible ||
            hud.spellBook?.isVisible ||
            this.dialogueSystem?.isVisible ||
            this.shopSystem?.isVisible
        );
    }
}
