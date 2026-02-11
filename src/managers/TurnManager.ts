/**
 * TurnManager.js - Gestor del sistema de turnos
 * Maneja el orden de turnos basado en Iniciativa
 */

import type Phaser from 'phaser';
import type { TurnOrderEntry } from '../types/index.js';
import { GameState, gameData } from '../core/GameState.js';

export class TurnManager {
    scene: Phaser.Scene;
    turnOrder: TurnOrderEntry[];
    currentTurnIndex: number;
    roundNumber: number;
    isActive: boolean;
    isPreparation: boolean;
    preparationTimeLeft: number;
    preparationTimer: Phaser.Time.TimerEvent | null;
    preparationCountdown: Phaser.Time.TimerEvent | null;
    turnCountdown: Phaser.Time.TimerEvent | null;
    turnTimeLeft: number;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;

        // Lista de entidades en combate (ordenada por iniciativa)
        this.turnOrder = [];

        // Índice del turno actual
        this.currentTurnIndex = 0;

        // Contador de rondas
        this.roundNumber = 0;

        // ¿Está activo el combate?
        this.isActive = false;

        // Timer de preparación
        this.preparationTimer = null;
        this.preparationCountdown = null;
        this.turnCountdown = null;
        this.isPreparation = false;
        this.preparationTimeLeft = 0;
        this.turnTimeLeft = 0;
    }

    isPreparationPhase(): boolean {
        return this.isActive && this.roundNumber === 0;
    }

    /**
     * Inicia un nuevo combate
     * @param {Array} entities - Array de entidades (Player, Enemigos)
     */
    startCombat(entities: TurnOrderEntry[]): void {
        console.log('[TurnManager] Iniciando combate...');

        // Cambiar estado del juego
        gameData.setState(GameState.COMBAT);

        this.isActive = true;
        this.roundNumber = 0; // 0 durante preparación
        this.currentTurnIndex = -1;

        // Calcular orden de turnos inicial (para saber quiénes están)
        const normalized = entities.map(e => (e as any)?.entity ?? e).filter(Boolean);
        this.turnOrder = this.calculateTurnOrder(normalized);

        // Iniciar Fase de Preparación
        this.startPreparation();
    }

    /**
     * Inicia la fase de posicionamiento
     */
    startPreparation(): void {
        console.log('[TurnManager] Fase de preparación iniciada');

        this.isPreparation = true;
        this.preparationTimeLeft = 20;

        // Emitir evento para UI (mostrar botón Listo, zonas, etc)
        this.scene.events.emit('combat-preparation-started', {
            turnOrder: this.turnOrder,
            duration: this.preparationTimeLeft
        });

        // Countdown cada segundo
        this.preparationCountdown = this.scene.time.addEvent({
            delay: 1000,
            repeat: 19,
            callback: () => {
                this.preparationTimeLeft--;
                this.scene.events.emit('preparation-countdown', this.preparationTimeLeft);

                if (this.preparationTimeLeft <= 0) {
                    this.finishPreparation();
                }
            }
        });
    }

    /**
     * Finaliza la preparación y arranca el combate
     */
    finishPreparation(): void {
        if (this.roundNumber > 0) return; // Ya empezó

        console.log('[TurnManager] Fin de preparación. ¡A Luchar!');

        this.isPreparation = false;

        // Cancelar countdown si existe
        if (this.preparationCountdown) {
            this.preparationCountdown.remove();
            this.preparationCountdown = null;
        }

        this.roundNumber = 1;
        this.currentTurnIndex = 0;

        // Recalcular orden por si algo cambió (equipamiento, etc)
        this.turnOrder = this.calculateTurnOrder(this.turnOrder);

        // Emitir evento para UI
        this.scene.events.emit('combat-started', {
            turnOrder: this.turnOrder,
            roundNumber: this.roundNumber
        });

        // Iniciar primer turno
        this.startTurn();
    }

    /**
     * Calcula el orden de turnos basado en iniciativa
     * En Dofus, la iniciativa depende de AGI y características
     */
    calculateTurnOrder(entities: TurnOrderEntry[]): TurnOrderEntry[] {
        const normalized = entities.map(e => (e as any)?.entity ?? e).filter(Boolean);
        // Clonar array y ordenar por iniciativa (mayor primero)
        return [...normalized].sort((a, b) => {
            const initA = this.getInitiative(a);
            const initB = this.getInitiative(b);
            return initB - initA;
        });
    }

    /**
     * Calcula la iniciativa de una entidad
     * Fórmula simplificada: Iniciativa base + AGI
     * TODO: Expandir con equipamiento y buffs
     */
    getInitiative(entity: TurnOrderEntry['entity']): number {
        const baseInitiative = 100;
        const agiBonus = entity.stats?.characteristics?.agi || 0;

        // Añadir algo de aleatoriedad al inicio del combate
        const randomFactor = Math.floor(Math.random() * 20);

        return baseInitiative + agiBonus + randomFactor;
    }

    /**
     * Inicia el turno de la entidad actual
     */
    startTurn(): void {
        const currentEntity = this.turnOrder[this.currentTurnIndex];

        console.log(`[TurnManager] Turno de: ${currentEntity.name || 'Player'} (Ronda ${this.roundNumber})`);

        // Resetear PA/PM de la entidad
        if (currentEntity.resetTurnPoints) {
            currentEntity.resetTurnPoints();
        }

        // Timer de turno para el jugador (30 segundos)
        if (this.isPlayerTurn()) {
            this.turnTimeLeft = 30;

            // Cancelar timer anterior si existe
            if (this.turnCountdown) {
                this.turnCountdown.remove();
            }

            this.turnCountdown = this.scene.time.addEvent({
                delay: 1000,
                repeat: 29,
                callback: () => {
                    this.turnTimeLeft--;
                    this.scene.events.emit('turn-countdown', this.turnTimeLeft);

                    if (this.turnTimeLeft <= 0) {
                        this.endTurn();
                    }
                }
            });
        }

        // Emitir evento
        this.scene.events.emit('turn-started', {
            entity: currentEntity,
            turnIndex: this.currentTurnIndex,
            roundNumber: this.roundNumber,
            turnTime: this.isPlayerTurn() ? 30 : 0
        });
    }

    /**
     * Termina el turno actual y pasa al siguiente
     */
    endTurn(): void {
        const currentEntity = this.turnOrder[this.currentTurnIndex];
        console.log(`[TurnManager] Fin del turno de: ${currentEntity.name || 'Player'}`);

        // Cancelar timer de turno si existe
        if (this.turnCountdown) {
            this.turnCountdown.remove();
            this.turnCountdown = null;
        }

        // Emitir evento de fin de turno
        this.scene.events.emit('turn-ended', {
            entity: currentEntity,
            turnIndex: this.currentTurnIndex
        });

        // Avanzar al siguiente turno
        this.nextTurn();
    }

    /**
     * Avanza al siguiente turno
     */
    nextTurn(): void {
        this.currentTurnIndex++;

        // Si llegamos al final, nueva ronda
        if (this.currentTurnIndex >= this.turnOrder.length) {
            this.currentTurnIndex = 0;
            this.roundNumber++;

            console.log(`[TurnManager] === RONDA ${this.roundNumber} ===`);

            this.scene.events.emit('round-started', {
                roundNumber: this.roundNumber
            });
        }

        // Actualizar timeline
        this.scene.events.emit('timeline-update', {
            currentIndex: this.currentTurnIndex
        });

        // Iniciar siguiente turno
        this.startTurn();
    }

    /**
     * Obtiene la entidad del turno actual
     */
    getCurrentEntity(): TurnOrderEntry['entity'] | undefined {
        return this.turnOrder[this.currentTurnIndex];
    }

    /**
     * Verifica si es el turno del jugador
     */
    isPlayerTurn(): boolean {
        const current = this.getCurrentEntity();
        // Asumir que el jugador no tiene flag isAI
        return current && !current.isAI;
    }

    /**
     * Remueve una entidad del combate (muerte, huida, etc.)
     */
    removeEntity(entity: TurnOrderEntry['entity']): void {
        const index = this.turnOrder.indexOf(entity);
        if (index > -1) {
            this.turnOrder.splice(index, 1);

            // Ajustar índice si es necesario
            if (index < this.currentTurnIndex) {
                this.currentTurnIndex--;
            }

            console.log(`[TurnManager] Entidad removida del combate`);

            // Verificar condiciones de victoria/derrota
            this.checkCombatEnd();
        }
    }

    /**
     * Verifica si el combate debe terminar
     * TODO: Implementar lógica de victoria/derrota
     */
    checkCombatEnd(): void {
        const playerAlive = this.turnOrder.some(e => !e.isAI);
        const enemiesAlive = this.turnOrder.some(e => e.isAI);

        if (!playerAlive) {
            this.endCombat('defeat');
        } else if (!enemiesAlive) {
            this.endCombat('victory');
        }
    }

    /**
     * Termina el combate
     * @param {string} result - 'victory' o 'defeat'
     */
    endCombat(result: 'victory' | 'defeat'): void {
        console.log(`[TurnManager] Combate terminado: ${result}`);

        this.isActive = false;
        gameData.setState(GameState.EXPLORATION);

        this.scene.events.emit('combat-ended', {
            result,
            roundNumber: this.roundNumber
        });

        // TODO: Dar recompensas si victoria
        // TODO: Game over si derrota
    }
    /**
     * Limpia recursos del TurnManager
     */
    destroy(): void {
        // Detener timers
        if (this.preparationCountdown) {
            this.preparationCountdown.remove();
            this.preparationCountdown = null;
        }

        if (this.turnCountdown) {
            this.turnCountdown.remove();
            this.turnCountdown = null;
        }

        // Limpiar referencias
        this.turnOrder = [];
        this.scene = null;
        this.isActive = false;

        console.log('[TurnManager] Destroyed');
    }
}
