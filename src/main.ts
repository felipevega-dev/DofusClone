/**
 * main.js - Configuración principal del juego
 * RPG Táctico Isométrico estilo Dofus
 */

import Phaser from 'phaser';
import RexUIPlugin from 'phaser3-rex-plugins/templates/ui/ui-plugin.js';

// Make Phaser available globally for all modules that reference it
window.Phaser = Phaser;

import { LoginScene } from './scenes/LoginScene.js';
import { ServerSelectionScene } from './scenes/ServerSelectionScene.js';
import { CharacterSelectionScene } from './scenes/CharacterSelectionScene.js';
import { CharacterCreationScene } from './scenes/CharacterCreationScene.js';
import { MainMenu } from './scenes/MainMenu.js';
import { WorldScene } from './scenes/WorldScene.js';
import { CombatUI } from './scenes/CombatUI.js';
import { GameHUD } from './scenes/GameHUD.js';
import { VictoryPanel } from './ui/VictoryPanel.js';
import { DefeatPanel } from './ui/DefeatPanel.js';
import { PauseScene } from './scenes/PauseScene.js';
import { OptionsScene } from './scenes/OptionsScene.js';
import { GameState, gameData } from './core/GameState.js';

// Re-exportar para compatibilidad
export { GameState, gameData };

// Configuración de Phaser 3
const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#2d2d44',

    pixelArt: false,
    roundPixels: true,

    scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER
    },

    scene: [LoginScene, ServerSelectionScene, CharacterSelectionScene, CharacterCreationScene, MainMenu, WorldScene, CombatUI, GameHUD, VictoryPanel, DefeatPanel, PauseScene, OptionsScene],

    physics: {
        default: 'arcade',
        arcade: {
            debug: false
        }
    },

    plugins: {
        scene: [{
            key: 'rexUI',
            plugin: RexUIPlugin,
            mapping: 'rexUI'
        }]
    }
};

// Crear instancia del juego
const game = new Phaser.Game(config);

console.log('[Tactical RPG] Juego inicializado');
