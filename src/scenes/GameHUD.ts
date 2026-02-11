/**
 * GameHUD.js - Escena de Interfaz de Usuario (Overlay)
 * Maneja elementos estáticos que no deben verse afectados por la cámara del mundo
 */

import Phaser from 'phaser';
import { ContextMenu } from '../ui/ContextMenu.js';
import { Inventory } from '../ui/Inventory.js';
import { StatsPanel } from '../ui/StatsPanel.js';
import { SpellBook } from '../ui/SpellBook.js';
import { MissionPanel } from '../ui/MissionPanel.js';
import { Theme } from '../styles/theme.js';
import { gameData } from '../core/GameState.js';

export class GameHUD extends Phaser.Scene {
    worldScene: any;
    contextMenu: ContextMenu;
    inventory: Inventory;
    statsPanel: StatsPanel;
    spellBook: SpellBook;
    missionPanel: MissionPanel;
    menuDock: Phaser.GameObjects.Container;
    stateText: Phaser.GameObjects.Text;
    playerInfoText: Phaser.GameObjects.Text;
    spellText: Phaser.GameObjects.Text;

    constructor() {
        super({ key: 'GameHUD' });
    }

    preload() {
        // Cargar iconos de stats
        this.load.image('icon_vit', 'src/assets/img/icons/stats/vitalidad.png');
        this.load.image('icon_str', 'src/assets/img/icons/stats/fuerza.png');
        this.load.image('icon_int', 'src/assets/img/icons/stats/inte.png');
        this.load.image('icon_agi', 'src/assets/img/icons/stats/agilidad.png');
        this.load.image('icon_cha', 'src/assets/img/icons/stats/suerte.png');
        this.load.image('icon_wis', 'src/assets/img/icons/stats/sab.png');
        this.load.image('icon_pa', 'src/assets/img/icons/stats/pa.png');
        this.load.image('icon_pm', 'src/assets/img/icons/stats/pm.png');
        this.load.image('icon_ini', 'src/assets/img/icons/stats/ini.png');

        // Cargar iconos de menu HUD
        this.load.image('icon_stats_hud', 'src/assets/img/icons/UI/caracteristicas.png');
        this.load.image('icon_spells_hud', 'src/assets/img/icons/UI/hechizos.png');
        this.load.image('icon_inventory_hud', 'src/assets/img/icons/UI/inventario.png');
        this.load.image('icon_map_hud', 'src/assets/img/icons/UI/mapa.png');
        this.load.image('icon_quests_hud', 'src/assets/img/icons/UI/misiones.png');
    }

    create(data) {
        this.worldScene = data.worldScene;

        // Elementos de UI
        this.createMenuDock();
        this.createZoneInfo();
        this.createPlayerInfo();
        this.createSpellInfo();

        this.contextMenu = new ContextMenu(this, this.worldScene);
        this.contextMenu.create();

        // Inventory
        this.inventory = new Inventory(this);

        // Stats Panel (RexUI enabled)
        this.statsPanel = new StatsPanel(this);

        // SpellBook (RexUI enabled)
        this.spellBook = new SpellBook(this);

        // Mission Panel
        this.missionPanel = new MissionPanel(this);

        // Compartir referencias con WorldScene para compatibilidad
        if (this.worldScene) {
            this.worldScene.inventory = this.inventory;
            this.worldScene.statsPanel = this.statsPanel;
            this.worldScene.spellBook = this.spellBook;
            this.worldScene.missionPanel = this.missionPanel;
        }

        // Escuchar eventos del WorldScene
        this.setupEvents();

        // Inicializar valores si es posible
        if (this.worldScene && this.worldScene.player) {
            this.updatePlayerInfo(this.worldScene.player);
            if (this.inventory) {
                this.inventory.create(this.worldScene.player);
            }
            // Stats Panel init
            this.statsPanel.create(this.worldScene.player);

            // SpellBook init
            this.spellBook.create(this.worldScene.player);
        }
        if (this.worldScene && this.worldScene.worldMap) {
            this.updateZoneName(this.worldScene.worldMap.getCurrentZone().name);
        }
    }

    createMenuDock() {
        // Contenedor del dock en la parte inferior
        const width = this.scale.width;
        const height = this.scale.height;

        this.menuDock = this.add.container(width / 2, height - 50);

        // Fondo del dock
        const bgWidth = 300;
        const bgHeight = 60;
        const bg = this.add.rectangle(0, 0, bgWidth, bgHeight, 0x000000, 0.7)
            .setStrokeStyle(2, Theme.hex(Theme.colors.borderHighlight));

        this.menuDock.add(bg);

        // Iconos
        const icons = [
            { key: 'icon_spells_hud', callback: () => this.spellBook && this.spellBook.toggle(), tooltip: 'Hechizos (S)' },
            { key: 'icon_stats_hud', callback: () => this.statsPanel && this.statsPanel.toggle(), tooltip: 'Características (P)' },
            { key: 'icon_inventory_hud', callback: () => this.inventory && this.inventory.toggle(), tooltip: 'Inventario (I)' },
            { key: 'icon_quests_hud', callback: () => this.missionPanel && this.missionPanel.toggle(), tooltip: 'Misiones (Q)' },
            { key: 'icon_map_hud', callback: () => this.worldScene && this.worldScene.worldMap && this.worldScene.worldMap.toggleFullMap(), tooltip: 'Mapa (M)' }
        ];

        const spacing = 55;
        const startX = -((icons.length - 1) * spacing) / 2;

        icons.forEach((item, index) => {
            const btn = this.add.image(startX + index * spacing, 0, item.key)
                .setInteractive({ useHandCursor: true });

            // Asumiendo tamaño original, forzamos un tamaño consistente si es necesario
            btn.setDisplaySize(40, 40);

            const baseScale = btn.scaleX;

            btn.on('pointerover', () => {
                btn.setTint(0xdddddd);
                this.tweens.add({ targets: btn, scale: baseScale * 1.2, duration: 100 });
            });

            btn.on('pointerout', () => {
                btn.clearTint();
                this.tweens.add({ targets: btn, scale: baseScale, duration: 100 });
            });

            btn.on('pointerdown', item.callback);

            this.menuDock.add(btn);
        });
    }

    createZoneInfo() {
        this.stateText = this.add.text(15, 45, 'Zona: Cargando...', {
            fontSize: Theme.fonts.size.s,
            fontFamily: Theme.fonts.main,
            color: Theme.colors.textHighlight,
            backgroundColor: '#000000',
            padding: { x: 8, y: 4 },
            stroke: '#000',
            strokeThickness: 2
        });
    }

    createPlayerInfo() {
        this.playerInfoText = this.add.text(this.scale.width - 15, 15, '', {
            fontSize: Theme.fonts.size.s,
            fontFamily: Theme.fonts.main,
            color: '#fff',
            backgroundColor: '#000000',
            padding: { x: 10, y: 5 },
            align: 'right',
            stroke: '#000',
            strokeThickness: 2
        }).setOrigin(1, 0);
    }

    createSpellInfo() {
        this.spellText = this.add.text(15, 75, '', {
            fontSize: Theme.fonts.size.m,
            fontFamily: Theme.fonts.main,
            color: Theme.colors.buttonPrimary,
            backgroundColor: '#000000',
            padding: { x: 8, y: 4 },
            fontStyle: 'bold',
            stroke: '#000',
            strokeThickness: 2
        }).setVisible(false);
    }

    setupEvents() {
        const events = this.worldScene.events;

        events.on('update-hud-player', (player) => {
            this.updatePlayerInfo(player);
        });

        // Eventos legacy directos del WorldScene (por si acaso)
        events.on('update-player-hp', () => this.updatePlayerInfo(this.worldScene.player));
        events.on('update-player-xp', () => this.updatePlayerInfo(this.worldScene.player));

        events.on('update-hud-zone', (zoneName) => {
            this.updateZoneName(zoneName);
        });
        events.on('zone-changed', (zoneName) => {
            this.updateZoneName(zoneName);
        });

        events.on('spell-selected', (data) => {
            const spell = data.spell;
            this.spellText.setText(`${spell.icon} ${spell.name} (${spell.paCost}PA)`);
            this.spellText.setVisible(true);
        });

        events.on('spell-cancelled', () => {
            this.spellText.setVisible(false);
        });

        events.on('show-context-menu', (data) => {
            this.contextMenu.showForEnemy(data.group, data.x, data.y);
        });

        events.on('enemy-group-clicked', (data) => {
            this.contextMenu.showForEnemy(data.group, data.x, data.y);
        });

        // Forward UI events to blocking
        this.events.on('panel-opened', () => {
            if (this.worldScene) this.worldScene.isInputBlocked = true;
        });
        this.events.on('panel-closed', () => {
            if (this.worldScene) this.worldScene.isInputBlocked = false;
        });

        // Forward spell updates to WorldScene for persistence
        this.events.on('spell-levels-changed', (data) => {
            if (this.worldScene) {
                this.worldScene.events.emit('spell-levels-changed', data);
            }
        });

        // Teclas
        const keys = gameData.keyBindings;

        this.input.keyboard.on(`keydown-${keys.STATS || 'P'}`, () => {
            if (this.statsPanel) this.statsPanel.toggle();
        });

        this.input.keyboard.on(`keydown-${keys.INVENTORY || 'I'}`, () => {
            if (this.inventory) this.inventory.toggle();
        });

        this.input.keyboard.on(`keydown-${keys.SPELLBOOK || 'S'}`, () => {
            if (this.spellBook) this.spellBook.toggle();
        });

        this.input.keyboard.on(`keydown-${keys.QUESTS || 'Q'}`, () => {
            if (this.missionPanel) this.missionPanel.toggle();
        });

        // Resize
        this.scale.on('resize', this.handleResize, this);
    }

    updatePlayerInfo(player) {
        if (!player || !player.stats) return;
        if (!this.playerInfoText || !this.playerInfoText.active) return;

        const pts = player.stats.characteristicPoints || 0;
        const ptsText = pts > 0 ? ` [${pts}pts]` : '';

        this.playerInfoText.setText(
            `Nv${player.stats.level} | ❤️ ${player.stats.hp}/${player.stats.maxHp}\n` +
            `XP:${player.xp || 0} | 💰${player.kamas || 0}${ptsText}`
        );

        // Actualizar panel de stats si está visible (para ver regeneración en tiempo real)
        if (this.statsPanel && this.statsPanel.isVisible) {
            this.statsPanel.updateDisplay();
        }
    }

    updateZoneName(name) {
        this.stateText.setText(`Zona: ${name}`);
    }

    handleResize(gameSize) {
        const width = gameSize.width;
        if (this.playerInfoText) {
            this.playerInfoText.setX(width - 15);
        }
        if (this.menuDock) {
            this.menuDock.setPosition(width / 2, this.scale.height - 50);
        }
    }
}
