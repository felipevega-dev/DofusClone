/**
 * CombatUI.js - Interfaz superpuesta para combate
 * Muestra PA/PM, HP, botones de hechizos y control de turnos
 */

import Phaser from 'phaser';
import { GameState, gameData } from '../core/GameState.js';
import { Spell } from '../core/Spell.js';

export class CombatUI extends Phaser.Scene {
    worldScene: any;
    container: Phaser.GameObjects.Container;
    barsContainer: Phaser.GameObjects.Container;
    spellsContainer: Phaser.GameObjects.Container;
    statusMessage: Phaser.GameObjects.Text;
    tooltip: Phaser.GameObjects.Text | null;
    endTurnButton: { container: Phaser.GameObjects.Container; bg: Phaser.GameObjects.Graphics; hit: Phaser.GameObjects.Zone } | null;
    readyButton: { container: Phaser.GameObjects.Container; bg: Phaser.GameObjects.Graphics; hit: Phaser.GameObjects.Zone } | null;
    roundText: Phaser.GameObjects.Text;
    turnIndicator: Phaser.GameObjects.Text;
    hpBarObj: { fill: Phaser.GameObjects.Graphics; text: Phaser.GameObjects.Text; bgWidth: number } | null;
    paBarObj: { fill: Phaser.GameObjects.Graphics; text: Phaser.GameObjects.Text; bgWidth: number } | null;
    pmBarObj: { fill: Phaser.GameObjects.Graphics; text: Phaser.GameObjects.Text; bgWidth: number } | null;
    spellSlots: Array<{
        bg: Phaser.GameObjects.Graphics;
        icon: Phaser.GameObjects.Text;
        cost: Phaser.GameObjects.Text | null;
        zone: Phaser.GameObjects.Zone | null;
        spell: Spell | null;
        x: number;
        y: number;
    }>;
    selectedSlotIndex: number;
    inCombat: boolean;
    isInPreparation: boolean;
    paBar: any;
    pmBar: any;
    hpBar: any;
    paText: any;
    pmText: any;
    hpText: any;
    combatLogContainer: Phaser.GameObjects.Container | null;
    combatLogText: Phaser.GameObjects.Text | null;
    combatLogMessages: string[];

    constructor() {
        super({ key: 'CombatUI' });

        this.worldScene = null;

        // Elementos de UI
        this.container = null;
        this.paBar = null;
        this.pmBar = null;
        this.hpBar = null;
        this.paText = null;
        this.pmText = null;
        this.hpText = null;
        this.endTurnButton = null;
        this.roundText = null;
        this.turnIndicator = null;

        // Slots de hechizos
        this.spellSlots = [];
        this.selectedSlotIndex = -1;

        // Estado de combate
        this.inCombat = false;

        // Combat log
        this.combatLogContainer = null;
        this.combatLogText = null;
        this.combatLogMessages = [];
    }

    init(data) {
        this.worldScene = data.worldScene;
    }

    create() {
        console.log('[CombatUI] Inicializando UI...');

        // Contenedor principal (oculto por defecto)
        this.container = this.add.container(0, 0);
        this.container.setVisible(false);
        this.container.setScrollFactor(0); // Fijo en pantalla

        // Crear elementos de UI (optimizados)
        this.createResourceBars();
        this.createEndTurnButton();
        this.createReadyButton(); // Botón LISTO
        this.createSpellPanel();
        this.createRoundIndicator();
        this.createTurnIndicator();
        this.createStatusMessage(); // Mensajes flotantes de ayuda
        this.createCombatLog();

        // Suscribirse a eventos
        this.setupEventListeners();

        // Resize event
        this.scale.on('resize', this.handleResize, this);

        console.log('[CombatUI] UI lista');
    }

    handleResize(gameSize) {
        // Recalcular posiciones
        const width = gameSize.width;
        const height = gameSize.height;

        this.updatePositions(width, height);
    }

    updatePositions(width, height) {
        // Barras (HP/PA/PM) abajo izquierda
        this.barsContainer.setPosition(20, height - 120);

        // Panel de hechizos abajo centro (más arriba para no solaparse con menú)
        this.spellsContainer.setPosition(width / 2 - 275, height - 150);

        // Botón Fin Turno abajo derecha
        if (this.endTurnButton) {
            this.endTurnButton.container.setPosition(width - 100, height - 60);
        }

        // Botón Listo (misma pos que Fin Turno)
        if (this.readyButton) {
            this.readyButton.container.setPosition(width - 100, height - 60);
        }

        // Indicadores arriba centro
        if (this.roundText) this.roundText.setPosition(width / 2, 10);
        if (this.turnIndicator) this.turnIndicator.setPosition(width / 2, 40);
        if (this.statusMessage) this.statusMessage.setPosition(width / 2, height / 2 - 100);
        if (this.combatLogContainer) this.combatLogContainer.setPosition(20, height - 260);
    }

    /**
     * Crea las barras de PA, PM y HP (Panel compacto abajo izquierda)
     */
    createResourceBars() {
        this.barsContainer = this.add.container(20, 520);
        this.container.add(this.barsContainer);

        const barWidth = 140;
        const barHeight = 12;

        // Fondo panel
        const panelBg = this.add.graphics();
        panelBg.fillStyle(0x111111, 0.85);
        panelBg.fillRoundedRect(0, 0, barWidth + 20, 90, 8);
        panelBg.lineStyle(1, 0x444444, 1);
        panelBg.strokeRoundedRect(0, 0, barWidth + 20, 90, 8);
        this.barsContainer.add(panelBg);

        // Helpers para barras
        const createBar = (y, color, label, current, max) => {
            const lbl = this.add.text(10, y, label, { fontSize: '12px', fontStyle: 'bold', color: color });

            const bg = this.add.graphics();
            bg.fillStyle(0x333333, 1);
            bg.fillRoundedRect(35, y + 2, barWidth - 30, barHeight, 4);

            const fill = this.add.graphics();

            const txt = this.add.text(barWidth + 10, y, `${current}`, { fontSize: '11px', color: '#fff' }).setOrigin(1, 0);

            this.barsContainer.add([lbl, bg, fill, txt]);
            return { fill, text: txt, bgWidth: barWidth - 30 };
        };

        this.hpBarObj = createBar(10, '#ff6666', 'HP', 50, 50);
        this.paBarObj = createBar(35, '#4488ff', 'PA', 6, 6);
        this.pmBarObj = createBar(60, '#44ff88', 'PM', 3, 3);
    }

    /**
     * Botón Fin de Turno (Rediseñado)
     */
    createEndTurnButton() {
        this.endTurnButton = this.createButton('FIN TURNO', 0xcc4444, () => this.onEndTurnClick());
        this.endTurnButton.container.setVisible(false);
    }

    /**
     * Botón LISTO (Fase preparación)
     */
    createReadyButton() {
        this.readyButton = this.createButton('LISTO!', 0x44aa44, () => this.onReadyClick());
        this.readyButton.container.setVisible(false);
    }

    createButton(text, color, callback) {
        const container = this.add.container(0, 0);
        this.container.add(container);

        const bg = this.add.graphics();
        bg.fillStyle(color, 1);
        bg.fillRoundedRect(-40, -20, 80, 40, 8);
        bg.lineStyle(2, 0xffffff, 0.5);
        bg.strokeRoundedRect(-40, -20, 80, 40, 8);
        container.add(bg);

        const txt = this.add.text(0, 0, text, {
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);
        container.add(txt);

        const hit = this.add.zone(0, 0, 80, 40).setInteractive({ useHandCursor: true });
        container.add(hit);

        hit.on('pointerdown', callback);
        hit.on('pointerover', () => container.setScale(1.05));
        hit.on('pointerout', () => container.setScale(1));

        return { container, bg, hit };
    }

    /**
     * Crea el panel de hechizos (Centrado abajo)
     */
    createSpellPanel() {
        this.spellsContainer = this.add.container(0, 0);
        this.container.add(this.spellsContainer);

        // Se llenará dinámicamente
        this.spellSlots = [];
    }

    // Helper status message
    createStatusMessage() {
        this.statusMessage = this.add.text(0, 0, '', {
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4,
            shadow: { blur: 4, color: '#000000', fill: true }
        }).setOrigin(0.5).setAlpha(0);
        this.container.add(this.statusMessage);
    }

    createCombatLog() {
        this.combatLogContainer = this.add.container(20, 320);
        this.container.add(this.combatLogContainer);

        const bg = this.add.graphics();
        bg.fillStyle(0x111111, 0.85);
        bg.fillRoundedRect(0, 0, 260, 120, 8);
        bg.lineStyle(1, 0x444444, 1);
        bg.strokeRoundedRect(0, 0, 260, 120, 8);
        this.combatLogContainer.add(bg);

        this.combatLogText = this.add.text(8, 6, '', {
            fontSize: '12px',
            color: '#dddddd',
            wordWrap: { width: 244 }
        });
        this.combatLogContainer.add(this.combatLogText);
        this.combatLogContainer.setVisible(false);
    }

    addCombatLogMessage(message: string) {
        this.combatLogMessages.push(message);
        if (this.combatLogMessages.length > 6) {
            this.combatLogMessages.shift();
        }
        if (this.combatLogText) {
            this.combatLogText.setText(this.combatLogMessages.join('\n'));
        }
    }

    showStatus(text) {
        this.statusMessage.setText(text);
        this.statusMessage.setAlpha(1);
        this.statusMessage.setScale(0);

        this.tweens.add({
            targets: this.statusMessage,
            scale: 1,
            duration: 300,
            ease: 'Back.out',
            onComplete: () => {
                this.tweens.add({
                    targets: this.statusMessage,
                    alpha: 0,
                    delay: 1500,
                    duration: 500
                });
            }
        });
    }

    /**
     * Muestra tooltip del hechizo
     */
    showSpellTooltip(spell, x, y) {
        if (this.tooltip) {
            this.tooltip.destroy();
        }

        this.tooltip = this.add.text(x, y, `${spell.name}\n${spell.description}`, {
            fontSize: '11px',
            color: '#ffffff',
            backgroundColor: '#333333',
            padding: { x: 8, y: 4 },
            wordWrap: { width: 150 }
        }).setDepth(2000);
        this.container.add(this.tooltip);
    }

    /**
     * Oculta el tooltip
     */
    hideSpellTooltip() {
        if (this.tooltip) {
            this.tooltip.destroy();
            this.tooltip = null;
        }
    }

    /**
     * Crea el indicador de ronda
     */
    createRoundIndicator() {
        this.roundText = this.add.text(400, 10, 'Ronda 1', {
            fontSize: '18px',
            color: '#ffcc00',
            fontStyle: 'bold',
            backgroundColor: '#000000',
            padding: { x: 15, y: 5 }
        }).setOrigin(0.5, 0);

        this.container.add(this.roundText);
    }

    /**
     * Crea el indicador de turno
     */
    createTurnIndicator() {
        this.turnIndicator = this.add.text(400, 40, 'Tu turno', {
            fontSize: '14px',
            color: '#44ff44',
            fontStyle: 'bold',
            backgroundColor: '#000000',
            padding: { x: 10, y: 3 }
        }).setOrigin(0.5, 0);

        this.container.add(this.turnIndicator);
    }

    /**
     * Configura listeners de eventos
     */
    /**
     * Llena el panel de hechizos (ahora se puede llamar al actualizar hechizos)
     */
    fillSpellPanel() {
        this.spellsContainer.removeAll(true);
        this.spellSlots = [];

        // Hechizos desde WorldScene (sincronizados con SpellBook)
        const spells = this.worldScene.playerSpells || [];

        if (spells.length === 0) {
            console.log('[CombatUI] No hay hechizos equipados.');
        }

        const size = 50;
        const space = 5; // Reducido para que quepan 10
        const maxSlots = 10; // Siempre mostrar 10 casillas
        const totalWidth = maxSlots * (size + space);

        // Fondo
        const bg = this.add.graphics();
        bg.fillStyle(0x111111, 0.9);
        bg.fillRoundedRect(-10, -10, totalWidth + 10, size + 20, 8);
        bg.lineStyle(1, 0x555555, 1);
        bg.strokeRoundedRect(-10, -10, totalWidth + 10, size + 20, 8);
        this.spellsContainer.add(bg);

        // Crear 10 slots (algunos vacíos si no hay suficientes hechizos)
        for (let i = 0; i < maxSlots; i++) {
            const spell = spells[i]; // Puede ser undefined si no hay suficientes hechizos
            const x = i * (size + space);
            const y = 0;

            const slotBg = this.add.graphics();
            slotBg.fillStyle(spell ? 0x333333 : 0x222222, 1);
            slotBg.fillRoundedRect(x, y, size, size, 6);
            slotBg.lineStyle(2, spell ? spell.color : 0x444444, 1);
            slotBg.strokeRoundedRect(x, y, size, size, 6);
            this.spellsContainer.add(slotBg);

            // Mostrar número de tecla (1-9, 0 para el slot 10)
            const keyLabel = i === 9 ? '0' : (i + 1).toString();
            const key = this.add.text(x + 4, y + 2, keyLabel, { fontSize: '10px', color: '#aaa' }).setOrigin(0);
            this.spellsContainer.add(key);

            if (spell) {
                // Slot con hechizo
                const icon = this.add.text(x + size / 2, y + size / 2, spell.icon, { fontSize: '24px' }).setOrigin(0.5);
                this.spellsContainer.add(icon);

                const cost = this.add.text(x + size - 4, y + size - 4, spell.paCost, {
                    fontSize: '12px', fontStyle: 'bold', color: '#4488ff', stroke: '#000', strokeThickness: 2
                }).setOrigin(1);
                this.spellsContainer.add(cost);

                const zone = this.add.zone(x + size / 2, y + size / 2, size, size).setInteractive({ useHandCursor: true });
                zone.on('pointerdown', () => this.onSpellClick(i));
                zone.on('pointerover', () => {
                    this.showSpellTooltip(spell, this.spellsContainer.x + x, this.spellsContainer.y - 50);
                    slotBg.alpha = 0.8;
                });
                zone.on('pointerout', () => {
                    this.hideSpellTooltip();
                    slotBg.alpha = 1;
                });
                this.spellsContainer.add(zone);

                this.spellSlots.push({ bg: slotBg, icon, cost, zone, spell, x, y });
            } else {
                // Slot vacío
                const emptyText = this.add.text(x + size / 2, y + size / 2, '—', {
                    fontSize: '20px',
                    color: '#444444'
                }).setOrigin(0.5);
                this.spellsContainer.add(emptyText);

                this.spellSlots.push({ bg: slotBg, icon: emptyText, cost: null, zone: null, spell: null, x, y });
            }
        }
    }

    setupEventListeners() {
        const ws = this.worldScene;

        // Fase de preparación
        ws.events.on('combat-preparation-started', (data) => {
            this.container.setVisible(true);
            this.readyButton.container.setVisible(true);
            this.endTurnButton.container.setVisible(false);
            this.isInPreparation = true;
            if (this.combatLogContainer) this.combatLogContainer.setVisible(true);

            this.roundText.setText('PREPARACIÓN');
            this.turnIndicator.setText(`Colócate en las casillas azules (${data.duration}s)`);
            this.showStatus('¡PREPÁRATE!');

            // Llenar hechizos y barras
            this.fillSpellPanel();
            this.updateAllBars();
            this.disableSpellSlots(); // No se puede atacar en preparación
            this.updatePositions(this.scale.width, this.scale.height);
        });

        // Countdown de preparación
        ws.events.on('preparation-countdown', (timeLeft) => {
            this.turnIndicator.setText(`Colócate en las casillas azules (${timeLeft}s)`);
            if (timeLeft <= 5) {
                this.turnIndicator.setColor('#ff6666');
            }
        });

        ws.events.on('combat-started', (data) => {
            this.container.setVisible(true);
            this.readyButton.container.setVisible(false);
            this.endTurnButton.container.setVisible(true);
            this.isInPreparation = false;
            this.inCombat = true;
            if (this.combatLogContainer) this.combatLogContainer.setVisible(true);

            this.roundText.setText(`Ronda ${data.roundNumber}`);
            this.showStatus('¡COMBATE!');
            this.updateAllBars();
        });

        // Eventos generales
        ws.events.on('combat-ended', (data) => {
            this.container.setVisible(false);
            this.inCombat = false;
            this.isInPreparation = false;
            if (this.combatLogContainer) this.combatLogContainer.setVisible(false);

            // Limpiar elementos visuales
            this.spellsContainer.removeAll(true);
            this.spellSlots = [];
            this.unhighlightAllSlots();

            this.showCombatResult(data.result);
        });

        ws.events.on('player-pm-changed', (currentPM) => this.updatePMBar(currentPM, ws.player.stats.pm));
        ws.events.on('player-pa-changed', (currentPA) => {
            this.updatePABar(currentPA, ws.player.stats.pa);
            this.updateSpellSlots(currentPA);
        });
        ws.events.on('player-hp-changed', (currentHP, maxHP) => this.updateHPBar(currentHP, maxHP));

        ws.events.on('round-started', (data) => this.roundText.setText(`Ronda ${data.roundNumber}`));

        ws.events.on('turn-started', (data) => {
            if (data.entity.isAI) {
                this.turnIndicator.setText(`Turno: ${data.entity.name}`);
                this.turnIndicator.setColor('#ff6666');
                this.disableSpellSlots();
                this.endTurnButton.container.setAlpha(0.5);
                ws.executeEnemyTurn(data.entity);
            } else {
                this.turnIndicator.setText(`¡TU TURNO! (${data.turnTime || 30}s)`);
                this.turnIndicator.setColor('#44ff44');
                this.enableSpellSlots();
                this.endTurnButton.container.setAlpha(1);
                this.showStatus('TU TURNO');
            }
        });

        // Countdown de turno
        ws.events.on('turn-countdown', (timeLeft) => {
            this.turnIndicator.setText(`¡TU TURNO! (${timeLeft}s)`);
            if (timeLeft <= 5) {
                this.turnIndicator.setColor('#ff6666');
            }
        });

        ws.events.on('spell-selected', (data) => this.highlightSpellSlot(data.index));
        ws.events.on('spell-cancelled', () => this.unhighlightAllSlots());
        ws.events.on('spells-changed', () => {
            if (!this.container.visible) return;
            this.fillSpellPanel();
            this.updateSpellSlots(ws.player.stats.currentPA);
        });
        ws.events.on('combat-log', (message) => this.addCombatLogMessage(message));
        ws.events.on('combat-message', (message) => this.addCombatLogMessage(message));

        // Input teclado global para combate (spacebar funciona para Ready y End Turn)
        this.input.keyboard.on('keydown-SPACE', () => {
            if (!this.inCombat && !this.isInPreparation) return;
            if (this.isInPreparation) {
                this.onReadyClick();
            } else {
                this.onEndTurnClick();
            }
        });
        this.input.keyboard.on('keydown-ONE', () => this.onSpellClick(0));
        this.input.keyboard.on('keydown-TWO', () => this.onSpellClick(1));
        this.input.keyboard.on('keydown-THREE', () => this.onSpellClick(2));
        this.input.keyboard.on('keydown-FOUR', () => this.onSpellClick(3));
        this.input.keyboard.on('keydown-FIVE', () => this.onSpellClick(4));
        this.input.keyboard.on('keydown-SIX', () => this.onSpellClick(5));
        this.input.keyboard.on('keydown-SEVEN', () => this.onSpellClick(6));
        this.input.keyboard.on('keydown-EIGHT', () => this.onSpellClick(7));
        this.input.keyboard.on('keydown-NINE', () => this.onSpellClick(8));
        this.input.keyboard.on('keydown-ZERO', () => this.onSpellClick(9));
        this.input.keyboard.on('keydown-ESC', () => {
            if (this.worldScene.spellManager.selectedSpell) {
                this.worldScene.cancelSpell();
            }
        });
    }

    onReadyClick() {
        this.worldScene.finishPreparation();
    }

    // Métodos de update visual
    updateHPBar(current, max) {
        if (!this.hpBarObj) return;
        const pct = Math.max(0, current / max);
        this.hpBarObj.fill.clear();
        this.hpBarObj.fill.fillStyle(pct > 0.5 ? 0x44ff44 : (pct > 0.25 ? 0xffaa00 : 0xff4444), 1);
        this.hpBarObj.fill.fillRoundedRect(35, 12, this.hpBarObj.bgWidth * pct, 12, 4);
        this.hpBarObj.text.setText(`${current}/${max}`);
    }

    updatePABar(current, max) {
        if (!this.paBarObj) return;
        const pct = Math.max(0, current / max);
        this.paBarObj.fill.clear();
        this.paBarObj.fill.fillStyle(0x4488ff, 1);
        this.paBarObj.fill.fillRoundedRect(35, 37, this.paBarObj.bgWidth * pct, 12, 4);
        this.paBarObj.text.setText(`${current}/${max}`);
    }

    updatePMBar(current, max) {
        if (!this.pmBarObj) return;
        const pct = Math.max(0, current / max);
        this.pmBarObj.fill.clear();
        this.pmBarObj.fill.fillStyle(0x44ff88, 1);
        this.pmBarObj.fill.fillRoundedRect(35, 62, this.pmBarObj.bgWidth * pct, 12, 4);
        this.pmBarObj.text.setText(`${current}/${max}`);
    }

    /**
     * Actualiza todas las barras de recursos
     */
    updateAllBars() {
        const player = this.worldScene?.player;
        if (!player) return;

        this.updateHPBar(player.stats.hp, player.stats.maxHp);
        this.updatePABar(player.stats.currentPA, player.stats.pa);
        this.updatePMBar(player.stats.currentPM, player.stats.pm);
    }

    /**
     * Actualiza la disponibilidad visual de los slots de hechizos según PA
     */
    updateSpellSlots(currentPA) {
        for (const slot of this.spellSlots) {
            if (!slot.spell) continue;
            const canUse = currentPA >= slot.spell.paCost;
            slot.icon.setAlpha(canUse ? 1 : 0.4);
        }
    }

    /**
     * Click en un slot de hechizo
     */
    onSpellClick(index) {
        if (!this.worldScene.turnManager.isPlayerTurn()) return;
        this.worldScene.selectSpell(index);
    }

    // ... Highlight helpers se mantienen similares pero usando spellSlots structure nueva
    highlightSpellSlot(index) {
        this.unhighlightAllSlots();
        const slot = this.spellSlots[index];
        if (slot) {
            slot.bg.lineStyle(3, 0xffffff, 1);
            slot.bg.strokeRoundedRect(slot.x, slot.y, 50, 50, 6);
            this.selectedSlotIndex = index;
        }
    }

    unhighlightAllSlots() {
        for (const slot of this.spellSlots) {
            if (!slot.spell) continue;
            slot.bg.lineStyle(2, slot.spell.color, 1);
            slot.bg.strokeRoundedRect(slot.x, slot.y, 50, 50, 6);
        }
        this.selectedSlotIndex = -1;
    }

    // ... disableSpellSlots, enableSpellSlots logic same but accessing slot.zone
    enableSpellSlots() {
        this.updateSpellSlots(this.worldScene.player.stats.currentPA);
        for (const slot of this.spellSlots) {
            if (slot.zone) slot.zone.setInteractive();
        }
    }

    disableSpellSlots() {
        for (const slot of this.spellSlots) {
            if (slot.zone) slot.zone.disableInteractive();
            slot.icon.setAlpha(0.5);
        }
    }

    /**
     * Click en fin de turno
     */
    onEndTurnClick() {
        console.log('[CombatUI] Botón Fin Turno clickeado.');

        const turnManager = this.worldScene?.turnManager;
        if (!turnManager) {
            console.warn('[CombatUI] TurnManager no encontrado');
            return;
        }

        if (gameData.currentState !== GameState.COMBAT) {
            console.warn('[CombatUI] No estamos en combate:', gameData.currentState);
            return;
        }

        const isPlayerTurn = turnManager.isPlayerTurn();
        console.log(`[CombatUI] Es turno jugador? ${isPlayerTurn}`);

        if (isPlayerTurn) {
            this.worldScene.cancelSpell();
            turnManager.endTurn();
        } else {
            // Feedback visual si no es turno
            this.endTurnButton.container.setAlpha(0.5);
            this.tweens.add({
                targets: this.endTurnButton.container,
                alpha: 1,
                duration: 200,
                yoyo: true
            });
            console.warn('[CombatUI] No es tu turno');
        }
    }

    /**
     * Muestra resultado del combate
     */
    showCombatResult(result) {
        const color = result === 'victory' ? '#44ff44' : '#ff4444';
        const text = result === 'victory' ? '¡VICTORIA!' : 'DERROTA';

        const resultText = this.add.text(400, 300, text, {
            fontSize: '48px',
            color: color,
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(3000);

        this.tweens.add({
            targets: resultText,
            scale: 1.2,
            duration: 500,
            yoyo: true,
            repeat: 1,
            onComplete: () => {
                this.tweens.add({
                    targets: resultText,
                    alpha: 0,
                    duration: 1000,
                    delay: 1000,
                    onComplete: () => resultText.destroy()
                });
            }
        });
    }

    /**
     * Limpieza al destruir la escena
     */
    shutdown() {
        // Limpiar event listeners para evitar memory leaks
        this.scale.off('resize', this.handleResize, this);

        // Remove keyboard listeners created in setupEventListeners
        const keys = gameData.keyBindings;
        this.input.keyboard.off('keydown-SPACE');
        this.input.keyboard.off('keydown-ONE');
        this.input.keyboard.off('keydown-TWO');
        this.input.keyboard.off('keydown-THREE');
        this.input.keyboard.off('keydown-FOUR');
        this.input.keyboard.off('keydown-FIVE');
        this.input.keyboard.off('keydown-SIX');
        this.input.keyboard.off('keydown-SEVEN');
        this.input.keyboard.off('keydown-EIGHT');
        this.input.keyboard.off('keydown-NINE');
        this.input.keyboard.off('keydown-ZERO');
        this.input.keyboard.off('keydown-ESC');
    }
}
