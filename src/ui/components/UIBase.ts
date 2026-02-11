import Phaser from 'phaser';
import { Theme } from '../../styles/theme.js';

export class UIBase {
    scene: Phaser.Scene;
    isVisible: boolean;
    container: Phaser.GameObjects.Container | null;
    width: number;
    height: number;
    panelColor: number;
    borderColor: number;
    borderWidth: number;
    borderRadius: number;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;
        this.isVisible = false;
        this.container = null;

        // Default settings
        this.width = 400;
        this.height = 300;
        this.panelColor = Theme.hex(Theme.colors.panelBg);
        this.borderColor = Theme.hex(Theme.colors.border);
        this.borderWidth = Theme.ui.borderWidth;
        this.borderRadius = Theme.ui.borderRadius;
    }

    /**
     * Inicializa el contenedor y el fondo base
     * @param {number} x - Posición X
     * @param {number} y - Posición Y
     * @param {number} width - Ancho del panel
     * @param {number} height - Alto del panel
     * @param {string} title - Título del panel
     */
    init(x: number, y: number, width: number, height: number, title?: string): Phaser.GameObjects.Container {
        this.width = width;
        this.height = height;

        // Container principal
        this.container = this.scene.add.container(x, y);
        const uiDepth = (Theme.ui as any).depth || 3000;
        this.container.setDepth(uiDepth); // Default depth
        this.container.setVisible(false);

        // Overlay (Opcional, puede ser configurado)
        this.createOverlay();

        // Panel Background
        this.createPanelBackground();

        // Header
        if (title) {
            this.createHeader(title);
        }

        // Close Button
        this.createCloseButton();

        return this.container;
    }

    createOverlay(): void {
        // Overlay global
        const { width: gameW, height: gameH } = this.scene.scale;
        const overlay = this.scene.add.graphics();
        overlay.fillStyle(0x000000, 0.6);
        overlay.fillRect(-gameW, -gameH, gameW * 2, gameH * 2);
        overlay.setInteractive(new Phaser.Geom.Rectangle(-gameW, -gameH, gameW * 2, gameH * 2), Phaser.Geom.Rectangle.Contains);
        // Al hacer click fuera, cerrar? Opcional
        // overlay.on('pointerdown', () => this.hide());
        this.container.add(overlay);
    }

    createPanelBackground(): void {
        const bg = this.scene.add.graphics();

        // Sombra
        bg.fillStyle(0x000000, 0.3);
        bg.fillRoundedRect(-this.width / 2 + 5, -this.height / 2 + 5, this.width, this.height, this.borderRadius);

        // Fondo principal
        bg.fillStyle(this.panelColor, 1);
        bg.fillRoundedRect(-this.width / 2, -this.height / 2, this.width, this.height, this.borderRadius);

        // Borde
        bg.lineStyle(this.borderWidth, this.borderColor, 1);
        bg.strokeRoundedRect(-this.width / 2, -this.height / 2, this.width, this.height, this.borderRadius);

        this.container.add(bg);
    }

    createHeader(titleText: string): void {
        const headerHeight = 50;
        const headerY = -this.height / 2 + 5;

        const headerBg = this.scene.add.graphics();
        headerBg.fillStyle(this.borderColor, 1);
        // Header con esquinas redondeadas solo arriba
        headerBg.fillRoundedRect(
            -this.width / 2 + 5,
            headerY,
            this.width - 10,
            headerHeight,
            { tl: this.borderRadius - 2, tr: this.borderRadius - 2, bl: 0, br: 0 }
        );
        this.container.add(headerBg);

        const title = this.scene.add.text(0, headerY + headerHeight / 2 - 2, titleText, Theme.getTextStyle('title'))
            .setOrigin(0.5);
        this.container.add(title);
    }

    createCloseButton(): void {
        const btnSize = 30;
        const x = this.width / 2 - 25;
        const y = -this.height / 2 + 25;

        const closeBtn = this.scene.add.text(x, y, '✕', {
            fontSize: '20px',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        closeBtn.on('pointerover', () => closeBtn.setScale(1.2));
        closeBtn.on('pointerout', () => closeBtn.setScale(1));
        closeBtn.on('pointerdown', () => this.hide());

        this.container.add(closeBtn);
    }

    show(): void {
        if (!this.container) return;
        this.updateDisplay(); // Hook para que las clases hijas actualicen datos
        this.container.setVisible(true);

        // Animación de entrada
        this.container.setScale(0.9);
        this.container.setAlpha(0);

        this.scene.tweens.add({
            targets: this.container,
            scale: 1,
            alpha: 1,
            duration: 200,
            ease: 'Back.out'
        });

        this.isVisible = true;
    }

    hide(): void {
        if (!this.container) return;

        this.scene.tweens.add({
            targets: this.container,
            scale: 0.9,
            alpha: 0,
            duration: 150,
            ease: 'Back.in',
            onComplete: () => {
                this.container.setVisible(false);
                this.isVisible = false;
            }
        });
    }

    toggle(): void {
        this.isVisible ? this.hide() : this.show();
    }

    // Método vacío para ser sobreescrito
    updateDisplay(): void { }
}
