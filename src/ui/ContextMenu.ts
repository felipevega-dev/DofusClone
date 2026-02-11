/**
 * ContextMenu.js - Menú contextual para interacciones
 * Aparece al hacer click en enemigos u objetos del mundo
 */

import Phaser from 'phaser';
import { Theme } from '../styles/theme.js';

interface MenuOption {
    text: string;
    action: string;
    color: string;
}

export class ContextMenu {
    scene: Phaser.Scene;
    worldScene: Phaser.Scene | null;
    container: Phaser.GameObjects.Container | null;
    isVisible: boolean;
    targetEntity: any;
    menuBounds: Phaser.Geom.Rectangle | null;

    constructor(scene: Phaser.Scene, worldScene: Phaser.Scene | null = null) {
        this.scene = scene;
        this.worldScene = worldScene; // Reference to WorldScene for event emission
        this.container = null;
        this.isVisible = false;
        this.targetEntity = null;
        this.menuBounds = null;
    }

    /**
     * Inicializa el menú
     */
    create(): void {
        this.container = this.scene.add.container(0, 0);
        this.container.setDepth(2500);
        this.container.setVisible(false);

        // Click fuera para cerrar
        this.scene.input.on('pointerdown', (pointer) => {
            if (this.isVisible) {
                // Verificar si el click fue fuera del menú
                const bounds = this.getMenuBounds();
                if (!Phaser.Geom.Rectangle.Contains(bounds, pointer.x, pointer.y)) {
                    this.hide();
                }
            }
        });
    }

    /**
     * Muestra el menú para un enemigo
     */
    showForEnemy(enemy: any, screenX: number, screenY: number): void {
        this.targetEntity = enemy;
        this.container.removeAll(true);

        const options = [
            { text: '⚔️ Atacar', action: 'attack', color: Theme.colors.buttonDanger },
            { text: '👁️ Examinar', action: 'examine', color: Theme.colors.magic }
        ];

        this.buildMenu(screenX, screenY, options, enemy.name || 'Enemigo');

        this.container.setVisible(true);
        this.isVisible = true;

        // Animación de entrada
        this.container.setScale(0.8);
        this.container.setAlpha(0);
        this.scene.tweens.add({
            targets: this.container,
            scale: 1,
            alpha: 1,
            duration: 150,
            ease: 'Back.out'
        });
    }

    /**
     * Construye el menú visual
     */
    buildMenu(x: number, y: number, options: MenuOption[], title: string): void {
        const menuWidth = 150;
        const optionHeight = 35;
        const titleHeight = 32;
        const menuHeight = titleHeight + options.length * optionHeight + 10;

        // Ajustar posición para no salir de pantalla (usar dimensiones reales)
        const screenWidth = this.scene.scale.width;
        const screenHeight = this.scene.scale.height;
        if (x + menuWidth > screenWidth) x = screenWidth - menuWidth - 10;
        if (y + menuHeight > screenHeight) y = screenHeight - menuHeight - 10;

        this.container.setPosition(x, y);

        // Sombra
        const shadow = this.scene.add.graphics();
        shadow.fillStyle(0x000000, 0.4);
        shadow.fillRoundedRect(4, 4, menuWidth, menuHeight, 8);
        this.container.add(shadow);

        // Fondo (estilo pergamino oscuro)
        const bg = this.scene.add.graphics();
        bg.fillStyle(Theme.hex(Theme.colors.background), 1);
        bg.fillRoundedRect(0, 0, menuWidth, menuHeight, 8);

        // Borde madera
        bg.lineStyle(2, Theme.hex(Theme.colors.borderLight), 1);
        bg.strokeRoundedRect(0, 0, menuWidth, menuHeight, 8);
        this.container.add(bg);

        // Título
        const titleText = this.scene.add.text(menuWidth / 2, 5, title, {
            fontSize: Theme.fonts.size.m,
            fontFamily: Theme.fonts.main,
            color: Theme.colors.panelBg,
            fontStyle: 'bold'
        }).setOrigin(0.5, 0);
        this.container.add(titleText);

        // Línea separadora
        const line = this.scene.add.graphics();
        line.lineStyle(1, Theme.hex(Theme.colors.border), 0.5);
        line.lineBetween(10, titleHeight, menuWidth - 10, titleHeight);
        this.container.add(line);

        // Opciones
        for (let i = 0; i < options.length; i++) {
            const opt = options[i];
            const optY = titleHeight + 5 + i * optionHeight;

            // Fondo de opción (para hover)
            const optBg = this.scene.add.graphics();
            this.container.add(optBg);

            const optText = this.scene.add.text(menuWidth / 2, optY + optionHeight / 2, opt.text, {
                fontSize: Theme.fonts.size.m,
                fontFamily: Theme.fonts.main,
                color: opt.color
            }).setOrigin(0.5);
            this.container.add(optText);

            // Zona interactiva
            const hitZone = this.scene.add.zone(menuWidth / 2, optY + optionHeight / 2, menuWidth - 10, optionHeight)
                .setInteractive({ useHandCursor: true });

            hitZone.on('pointerover', () => {
                optBg.clear();
                optBg.fillStyle(Theme.hex(Theme.colors.border), 0.3);
                optBg.fillRoundedRect(5, optY, menuWidth - 10, optionHeight - 2, 6);
                optText.setScale(1.05);
            });

            hitZone.on('pointerout', () => {
                optBg.clear();
                optText.setScale(1);
            });

            hitZone.on('pointerdown', () => {
                this.selectOption(opt.action);
            });

            this.container.add(hitZone);
        }

        // Guardar bounds para detección de click fuera
        this.menuBounds = new Phaser.Geom.Rectangle(x, y, menuWidth, menuHeight);
    }

    /**
     * Obtiene los límites del menú
     */
    getMenuBounds() {
        // Obtenemos coordenadas globales
        const x = this.container.x;
        const y = this.container.y;
        // Usamos el tamaño del bounds guardado pero con la posición actual
        return new Phaser.Geom.Rectangle(x, y, this.menuBounds?.width || 0, this.menuBounds?.height || 0);
    }

    /**
     * Maneja la selección de una opción
     */
    selectOption(action) {
        const target = this.targetEntity;
        this.hide();

        if (!target) return;

        // Emit to WorldScene if available (for combat logic), otherwise emit locally
        const eventTarget = this.worldScene ? this.worldScene.events : this.scene.events;

        switch (action) {
            case 'attack':
                eventTarget.emit('attack-enemy', { target });
                break;
            case 'examine':
                eventTarget.emit('examine-enemy', { target });
                break;
        }
    }

    /**
     * Oculta el menú
     */
    hide(): void {
        this.container.setVisible(false);
        this.isVisible = false;
        this.targetEntity = null;
    }
}

