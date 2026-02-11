/**
 * OptionsScene.js - Escena de opciones
 * Permite configurar audio y controles
 */

import Phaser from 'phaser';
import { gameData } from '../core/GameState.js';

export class OptionsScene extends Phaser.Scene {
    worldScene: any;
    currentTab: 'audio' | 'controls';
    audioContainer: Phaser.GameObjects.Container | null;
    controlsContainer: Phaser.GameObjects.Container | null;
    audioTab: Phaser.GameObjects.Text | null;
    controlsTab: Phaser.GameObjects.Text | null;

    constructor() {
        super({ key: 'OptionsScene' });
    }

    create(data) {
        this.worldScene = data.worldScene; // Referencia para acceder al AudioManager

        const { width, height } = this.scale;

        // Overlay similar a PauseScene
        const overlay = this.add.graphics();
        overlay.fillStyle(0x0a0a10, 0.9);
        overlay.fillRect(0, 0, width, height);

        // Panel principal
        const panelWidth = 600;
        const panelHeight = 500;
        const panelX = width / 2 - panelWidth / 2;
        const panelY = height / 2 - panelHeight / 2;

        this.add.graphics()
            .fillStyle(0x1a1a2e, 1)
            .fillRoundedRect(panelX, panelY, panelWidth, panelHeight, 20)
            .lineStyle(2, 0x4a4a8a, 0.5)
            .strokeRoundedRect(panelX, panelY, panelWidth, panelHeight, 20);

        // Título
        this.add.text(width / 2, panelY + 40, 'OPCIONES', {
            fontSize: '32px',
            fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        // Tabs
        this.currentTab = 'audio'; // 'audio' | 'controls'
        this.createTabs(panelX, panelY);

        // Contenedores de contenido
        this.audioContainer = this.add.container(0, 0);
        this.controlsContainer = this.add.container(0, 0);

        this.createAudioContent(panelX, panelY + 120);
        this.createControlsContent(panelX, panelY + 120);

        this.showTab('audio');

        // Botón Volver
        this.createButton(width / 2, panelY + panelHeight - 50, 'VOLVER', () => {
            this.saveAndExit();
        }, 0xff4444);
    }

    createTabs(panelX, panelY) {
        const tabY = panelY + 80;
        const tabWidth = 150;

        this.audioTab = this.createTabButton(panelX + 150, tabY, 'AUDIO', () => this.showTab('audio'));
        this.controlsTab = this.createTabButton(panelX + 450, tabY, 'CONTROLES', () => this.showTab('controls'));
    }

    createTabButton(x, y, text, callback) {
        const btn = this.add.text(x, y, text, {
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#8888aa'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        btn.on('pointerdown', callback);
        return btn;
    }

    showTab(tab) {
        this.currentTab = tab;

        // Actualizar visual de tabs
        this.audioTab.setColor(tab === 'audio' ? '#ffffff' : '#8888aa');
        this.controlsTab.setColor(tab === 'controls' ? '#ffffff' : '#8888aa');

        this.audioContainer.setVisible(tab === 'audio');
        this.controlsContainer.setVisible(tab === 'controls');
    }

    createAudioContent(x, y) {
        const width = 600;
        const centerX = this.scale.width / 2;

        // Mute Toggle Button
        const muteBtn = this.createToggleButton(
            centerX,
            y - 60,
            'Silenciar Música',
            this.worldScene && this.worldScene.audioManager ? this.worldScene.audioManager.isMusicMuted() : false,
            (isMuted) => {
                if (this.worldScene && this.worldScene.audioManager) {
                    if (isMuted) {
                        this.worldScene.audioManager.toggleMute();
                        if (!this.worldScene.audioManager.isMusicMuted()) {
                            // If it wasn't muted, toggle again
                            this.worldScene.audioManager.toggleMute();
                        }
                    } else {
                        if (this.worldScene.audioManager.isMusicMuted()) {
                            this.worldScene.audioManager.toggleMute();
                        }
                    }
                }
            }
        );
        this.audioContainer.add(muteBtn);

        // Master Volume
        this.createVolumeSlider(centerX, y, 'Volumen Maestro', 'masterVolume', val => {
            gameData.audioSettings.masterVolume = val;
            if (this.worldScene && this.worldScene.audioManager) {
                this.worldScene.audioManager.setMasterVolume(val);
            }
        });

        // Music Volume
        this.createVolumeSlider(centerX, y + 80, 'Música', 'musicVolume', val => {
            gameData.audioSettings.musicVolume = val;
            if (this.worldScene && this.worldScene.audioManager) {
                this.worldScene.audioManager.setMusicVolume(val);
            }
        });

        // SFX Volume
        this.createVolumeSlider(centerX, y + 160, 'Efectos', 'sfxVolume', val => {
            gameData.audioSettings.sfxVolume = val;
            if (this.worldScene && this.worldScene.audioManager) {
                this.worldScene.audioManager.setSFXVolume(val);
            }
        });

        this.audioContainer.add([/* Sliders son agregados al container dentro de createVolumeSlider? No, direct add */]);
    }

    createVolumeSlider(x, y, label, settingKey, onChange) {
        // Label
        const text = this.add.text(x - 150, y, label, { font: '18px Arial', color: '#ffffff' }).setOrigin(1, 0.5);
        this.audioContainer.add(text);

        // Bar Background
        const barWidth = 200;
        const barBg = this.add.graphics();
        barBg.fillStyle(0x444444, 1);
        barBg.fillRoundedRect(x - 100, y - 5, barWidth, 10, 5);
        this.audioContainer.add(barBg);

        // Bar Fill
        const barFill = this.add.graphics();
        this.audioContainer.add(barFill);

        // Knob
        const knob = this.add.image(x - 100 + (gameData.audioSettings[settingKey] * barWidth), y, 'knob')
            .setInteractive({ draggable: true }); // Usaremos graphics si no hay imagen

        // Fallback knob graphic if texture missing (likely)
        if (!this.textures.exists('knob')) {
            const g = this.add.graphics();
            g.fillStyle(0xffffff, 1);
            g.fillCircle(0, 0, 10);
            g.generateTexture('knob', 20, 20);
            g.destroy();
            knob.setTexture('knob');
        }

        this.audioContainer.add(knob);

        const updateVisuals = (value) => {
            barFill.clear();
            barFill.fillStyle(0x00aaff, 1);
            barFill.fillRoundedRect(x - 100, y - 5, value * barWidth, 10, 5);
            knob.x = x - 100 + (value * barWidth);
        };

        updateVisuals(gameData.audioSettings[settingKey]);

        knob.on('drag', (pointer, dragX) => {
            // Clamp
            let newX = Math.max(x - 100, Math.min(x - 100 + barWidth, dragX));
            knob.x = newX;

            const pct = (newX - (x - 100)) / barWidth;
            updateVisuals(pct);
            onChange(pct);
        });

        // Click on bar
        const zone = this.add.zone(x, y, barWidth + 20, 30).setInteractive();
        this.audioContainer.add(zone);
        zone.on('pointerdown', (pointer) => {
            let newX = Math.max(x - 100, Math.min(x - 100 + barWidth, pointer.x));
            const pct = (newX - (x - 100)) / barWidth;
            updateVisuals(pct);
            onChange(pct);
        });
    }

    createToggleButton(x, y, labelText, initialValue, onToggle) {
        // Container
        const container = this.add.container(x, y);
        let isOn = initialValue;

        // Label
        const label = this.add.text(-60, 0, labelText, {
            font: '18px Arial',
            color: '#ffffff'
        }).setOrigin(1, 0.5);

        // Toggle Background
        const bg = this.add.graphics();

        // Toggle Knob
        const knob = this.add.graphics();

        const updateVisuals = () => {
            bg.clear();
            bg.fillStyle(isOn ? 0x00aa00 : 0x444444, 1);
            bg.fillRoundedRect(0, -12, 50, 24, 12);

            knob.clear();
            knob.fillStyle(0xffffff, 1);
            knob.fillCircle(isOn ? 38 : 12, 0, 10);
        };

        updateVisuals();

        // Interactive zone
        const zone = this.add.zone(25, 0, 50, 24).setInteractive({ useHandCursor: true });

        zone.on('pointerdown', () => {
            isOn = !isOn;
            updateVisuals();
            onToggle(isOn);
        });

        container.add([label, bg, knob, zone]);
        return container;
    }

    createControlsContent(panelX, panelY) {
        const startY = panelY;
        const spacing = 50;
        let index = 0;

        const bindings = [
            { key: 'SPELL_1', label: 'Hechizo 1' },
            { key: 'SPELL_2', label: 'Hechizo 2' },
            { key: 'SPELL_3', label: 'Hechizo 3' },
            { key: 'SPELL_4', label: 'Hechizo 4' },
            { key: 'INVENTORY', label: 'Inventario' },
            { key: 'STATS', label: 'Estadísticas' },
            // { key: 'PAUSE', label: 'Pausa (ESC)' } // ESC ususally hard to rebind without risk
        ];

        bindings.forEach(binding => {
            const y = startY + (index * spacing);
            const centerX = this.scale.width / 2;

            // Label
            const label = this.add.text(centerX - 50, y, binding.label, {
                fontSize: '18px', color: '#aaaaaa'
            }).setOrigin(1, 0.5);

            // Key Button
            const keyText = gameData.keyBindings[binding.key];
            const btn = this.add.existing(new KeyBindButton(this, centerX + 50, y, keyText, (newKey) => {
                gameData.keyBindings[binding.key] = newKey;
                // Rebind immediately logic could go here or on save
            }));

            this.controlsContainer.add([label, btn]);
            index++;
        });
    }

    createButton(x, y, text, callback, color = 0x444444) {
        const btn = this.add.container(x, y);
        const bg = this.add.graphics()
            .fillStyle(color, 1)
            .fillRoundedRect(-100, -25, 200, 50, 10);

        const txt = this.add.text(0, 0, text, { fontSize: '20px', fontStyle: 'bold' }).setOrigin(0.5);

        btn.add([bg, txt]);
        btn.setSize(200, 50).setInteractive();
        btn.on('pointerdown', callback);

        // Hover effect
        btn.on('pointerover', () => bg.clear().fillStyle(0x666666, 1).fillRoundedRect(-100, -25, 200, 50, 10));
        btn.on('pointerout', () => bg.clear().fillStyle(color, 1).fillRoundedRect(-100, -25, 200, 50, 10));

        return btn;
    }

    saveAndExit() {
        // Actualizar bindings en WorldScene
        if (this.worldScene) {
            this.worldScene.updateKeyBindings();
        }

        this.scene.stop();
        this.scene.resume('PauseScene'); // Volver a PauseScene
    }

    shutdown() {
        // Cleanup when scene is stopped
        if (this.audioContainer) {
            this.audioContainer.destroy();
        }
        if (this.controlsContainer) {
            this.controlsContainer.destroy();
        }
    }
}

class KeyBindButton extends Phaser.GameObjects.Container {
    currentKey: string;
    onBind: (key: string) => void;
    waiting: boolean;
    bg: Phaser.GameObjects.Graphics;
    text: Phaser.GameObjects.Text;

    constructor(scene, x, y, initialKey, onBind) {
        super(scene, x, y);
        this.scene = scene;
        this.currentKey = initialKey;
        this.onBind = onBind;
        this.waiting = false;

        this.bg = scene.add.graphics({ fillStyle: { color: 0x333333 } });
        this.bg.fillRoundedRect(-40, -15, 80, 30, 5);

        this.text = scene.add.text(0, 0, initialKey, { fontSize: '16px', color: '#ffffff' }).setOrigin(0.5);

        this.add([this.bg, this.text]);
        this.setSize(80, 30).setInteractive();

        this.on('pointerdown', this.startListening, this);
    }

    startListening() {
        if (this.waiting) return;

        this.waiting = true;
        this.text.setText('...');
        this.bg.clear().fillStyle(0xff8800).fillRoundedRect(-40, -15, 80, 30, 5);

        // Capture next key
        const keyListener = (event) => {
            const keyName = event.key.toUpperCase();
            // Map common keys to readable format if needed (e.g. " " -> SPACE)

            // Validate key (avoid binding ESC which breaks menu nav)
            if (keyName === 'ESCAPE') {
                this.cancel();
                window.removeEventListener('keydown', keyListener);
                return;
            }

            this.currentKey = keyName.length === 1 ? keyName : keyName; // Simplify to char if possible? Phaser uses specific key codes usually 'ONE', 'A', etc.
            // Actually Phaser KeyCodes constants are often used. 
            // For simplicity in this implementation we might assume standard alphanumeric
            // But WorldScene input uses `keydown-ONE`. Phaser input keys are Uppercase named constants for special keys.
            // Letters are just 'A', 'B'. Numbers are 'ONE', 'TWO' logic in Phaser?
            // Actually Phaser `keydown-KEY` event emits the string key code.
            // Let's rely on Phaser's event.code or event.key.
            // The existing code uses `keydown-ONE`. That corresponds to `Phaser.Input.Keyboard.KeyCodes.ONE`.

            // Let's assume we map the user input to a Phaser-friendly string.
            // For now, let's accept the raw key code string if it's alphanumeric, or special map.
            // Simplification: Just allow alphanumeric.

            this.updateKey(this.fixKeyName(event));
            window.removeEventListener('keydown', keyListener);
        };

        // Use window listener to capture everything including UI keys
        window.addEventListener('keydown', keyListener);
    }

    fixKeyName(event) {
        // Map JS event key to our system expected strings
        // Based on WorldScene usage: 'ONE', 'I', 'P', 'ESC'
        let k = event.code.replace('Key', '').replace('Digit', '');
        if (k === '1') return 'ONE';
        if (k === '2') return 'TWO';
        if (k === '3') return 'THREE';
        if (k === '4') return 'FOUR';
        return k.toUpperCase();
    }

    updateKey(key) {
        this.waiting = false;
        this.text.setText(key);
        this.bg.clear().fillStyle(0x333333).fillRoundedRect(-40, -15, 80, 30, 5);
        this.onBind(key);
    }

    cancel() {
        this.waiting = false;
        this.text.setText(this.currentKey);
        this.bg.clear().fillStyle(0x333333).fillRoundedRect(-40, -15, 80, 30, 5);
    }
}
