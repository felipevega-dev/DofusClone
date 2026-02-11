/**
 * Timeline.js - Sistema de línea de tiempo de turnos
 * Muestra el orden de turnos con iconos de personajes (estilo Dofus)
 */

import type Phaser from 'phaser';

interface TimelineSlot {
    container: Phaser.GameObjects.Container;
    bg: Phaser.GameObjects.Graphics;
    portrait: Phaser.GameObjects.Graphics;
    hpBar: Phaser.GameObjects.Graphics;
    arrow: Phaser.GameObjects.Text | null;
    entity: any;
}

export class Timeline {
    scene: Phaser.Scene;
    x: number;
    y: number;
    container: Phaser.GameObjects.Container;
    slotSize: number;
    spacing: number;
    slots: TimelineSlot[];
    entities: any[];
    currentIndex: number;

    constructor(scene: Phaser.Scene, x: number, y: number) {
        this.scene = scene;
        this.x = x;
        this.y = y;

        // Contenedor principal
        this.container = scene.add.container(x, y);
        this.container.setDepth(1500);
        this.container.setVisible(false);

        // Configuración visual
        this.slotSize = 40;
        this.spacing = 5;

        // Referencias a los slots
        this.slots = [];

        // Entidades en la timeline
        this.entities = [];
        this.currentIndex = 0;
    }

    /**
     * Inicializa la timeline con las entidades del combate
     */
    init(entities: any[]): void {
        this.clear();
        this.entities = entities;
        this.currentIndex = 0;

        // Fondo de la timeline
        const bgWidth = entities.length * (this.slotSize + this.spacing) + 20;
        const bg = this.scene.add.graphics();
        bg.fillStyle(0x111111, 0.9);
        bg.fillRoundedRect(-10, -10, bgWidth, this.slotSize + 30, 8);
        bg.lineStyle(2, 0x444444, 1);
        bg.strokeRoundedRect(-10, -10, bgWidth, this.slotSize + 30, 8);
        this.container.add(bg);

        // Título
        const title = this.scene.add.text(bgWidth / 2 - 10, -5, 'TURNO', {
            fontSize: '10px',
            color: '#888888'
        }).setOrigin(0.5, 1);
        this.container.add(title);

        // Crear slots para cada entidad
        for (let i = 0; i < entities.length; i++) {
            const entity = entities[i];
            const slotX = i * (this.slotSize + this.spacing);

            const slot = this.createSlot(entity, slotX, 5, i === 0);
            this.slots.push(slot);
        }

        this.container.setVisible(true);
    }

    /**
     * Crea un slot individual para una entidad
     */
    createSlot(entity: any, x: number, y: number, isActive: boolean): TimelineSlot {
        const slotContainer = this.scene.add.container(x, y);

        // Fondo del slot
        const bg = this.scene.add.graphics();
        const bgColor = entity.isAI ? 0x662222 : 0x224466;
        const borderColor = isActive ? 0xffcc00 : 0x444444;
        const borderWidth = isActive ? 3 : 1;

        bg.fillStyle(bgColor, 1);
        bg.fillRoundedRect(0, 0, this.slotSize, this.slotSize, 4);
        bg.lineStyle(borderWidth, borderColor, 1);
        bg.strokeRoundedRect(0, 0, this.slotSize, this.slotSize, 4);
        slotContainer.add(bg);

        // Icono/retrato del personaje
        const portrait = this.scene.add.graphics();
        if (entity.isAI) {
            // Enemigo - cara roja
            portrait.fillStyle(0xff4444, 1);
            portrait.fillCircle(this.slotSize / 2, this.slotSize / 2, 14);
            portrait.fillStyle(0xffff00, 1);
            portrait.fillCircle(this.slotSize / 2 - 4, this.slotSize / 2 - 3, 2);
            portrait.fillCircle(this.slotSize / 2 + 4, this.slotSize / 2 - 3, 2);
        } else {
            // Jugador - cara azul
            portrait.fillStyle(0x4488ff, 1);
            portrait.fillCircle(this.slotSize / 2, this.slotSize / 2, 14);
            portrait.fillStyle(0xffffff, 1);
            portrait.fillCircle(this.slotSize / 2 - 4, this.slotSize / 2 - 3, 2);
            portrait.fillCircle(this.slotSize / 2 + 4, this.slotSize / 2 - 3, 2);
        }
        slotContainer.add(portrait);

        // Indicador de turno activo
        let arrow: Phaser.GameObjects.Text | null = null;
        if (isActive) {
            arrow = this.scene.add.text(this.slotSize / 2, -8, '▼', {
                fontSize: '12px',
                color: '#ffcc00'
            }).setOrigin(0.5);
            slotContainer.add(arrow);

            // Animación de pulso
            this.scene.tweens.add({
                targets: arrow,
                y: -5,
                duration: 500,
                yoyo: true,
                repeat: -1
            });
        }

        // HP mini-bar
        const hpPercent = entity.stats.hp / entity.stats.maxHp;
        const hpBar = this.scene.add.graphics();
        hpBar.fillStyle(0x333333, 1);
        hpBar.fillRect(2, this.slotSize - 6, this.slotSize - 4, 4);
        const hpColor = hpPercent > 0.5 ? 0x44ff44 : (hpPercent > 0.25 ? 0xffaa00 : 0xff4444);
        hpBar.fillStyle(hpColor, 1);
        hpBar.fillRect(2, this.slotSize - 6, (this.slotSize - 4) * hpPercent, 4);
        slotContainer.add(hpBar);

        this.container.add(slotContainer);

        return {
            container: slotContainer,
            bg,
            portrait,
            hpBar,
            arrow,
            entity
        };
    }

    /**
     * Actualiza la timeline al cambiar de turno
     */
    updateTurn(newIndex: number): void {
        this.currentIndex = newIndex;

        // Actualizar todos los slots
        for (let i = 0; i < this.slots.length; i++) {
            const slot = this.slots[i];
            const isActive = i === newIndex;
            const entity = slot.entity;

            // Redibujar fondo con nuevo estado
            slot.bg.clear();
            const bgColor = entity.isAI ? 0x662222 : 0x224466;
            const borderColor = isActive ? 0xffcc00 : 0x444444;
            const borderWidth = isActive ? 3 : 1;

            slot.bg.fillStyle(bgColor, 1);
            slot.bg.fillRoundedRect(0, 0, this.slotSize, this.slotSize, 4);
            slot.bg.lineStyle(borderWidth, borderColor, 1);
            slot.bg.strokeRoundedRect(0, 0, this.slotSize, this.slotSize, 4);

            if (isActive) {
                if (!slot.arrow) {
                    slot.arrow = this.scene.add.text(this.slotSize / 2, -8, '▼', {
                        fontSize: '12px',
                        color: '#ffcc00'
                    }).setOrigin(0.5);
                    slot.container.add(slot.arrow);
                    this.scene.tweens.add({
                        targets: slot.arrow,
                        y: -5,
                        duration: 500,
                        yoyo: true,
                        repeat: -1
                    });
                }
                slot.arrow.setVisible(true);
            } else if (slot.arrow) {
                slot.arrow.setVisible(false);
            }
        }
    }

    /**
     * Actualiza el HP de una entidad en la timeline
     */
    updateEntityHP(entity: any): void {
        const slot = this.slots.find(s => s.entity === entity);
        if (slot) {
            const hpPercent = entity.stats.hp / entity.stats.maxHp;
            slot.hpBar.clear();
            slot.hpBar.fillStyle(0x333333, 1);
            slot.hpBar.fillRect(2, this.slotSize - 6, this.slotSize - 4, 4);
            const hpColor = hpPercent > 0.5 ? 0x44ff44 : (hpPercent > 0.25 ? 0xffaa00 : 0xff4444);
            slot.hpBar.fillStyle(hpColor, 1);
            slot.hpBar.fillRect(2, this.slotSize - 6, (this.slotSize - 4) * hpPercent, 4);
        }
    }

    /**
     * Remueve una entidad de la timeline (muerte)
     */
    removeEntity(entity: any): void {
        const index = this.slots.findIndex(s => s.entity === entity);
        if (index > -1) {
            const slot = this.slots[index];

            // Fade out
            this.scene.tweens.add({
                targets: slot.container,
                alpha: 0,
                duration: 300,
                onComplete: () => {
                    slot.container.destroy();
                }
            });

            this.slots.splice(index, 1);
            this.entities = this.entities.filter(e => e !== entity);

            // Reorganizar slots restantes
            this.repositionSlots();
        }
    }

    /**
     * Reposiciona los slots después de remover uno
     */
    repositionSlots(): void {
        for (let i = 0; i < this.slots.length; i++) {
            const slot = this.slots[i];
            const targetX = i * (this.slotSize + this.spacing);

            this.scene.tweens.add({
                targets: slot.container,
                x: targetX,
                duration: 200
            });
        }
    }

    /**
     * Limpia la timeline
     */
    clear(): void {
        for (const slot of this.slots) {
            slot.container.destroy();
        }
        this.slots = [];
        this.container.removeAll(true);
    }

    /**
     * Oculta la timeline
     */
    hide(): void {
        this.container.setVisible(false);
    }

    /**
     * Muestra la timeline
     */
    show(): void {
        this.container.setVisible(true);
    }

    /**
     * Añade una entidad a la timeline (para invocaciones mid-combat)
     */
    addEntity(entity: any): void {
        this.entities.push(entity);

        const slotX = this.slots.length * (this.slotSize + this.spacing);
        const slot = this.createSlot(entity, slotX, 5, false);
        this.slots.push(slot);

        // Efecto de aparición
        slot.container.setAlpha(0);
        this.scene.tweens.add({
            targets: slot.container,
            alpha: 1,
            duration: 300
        });
    }
}
