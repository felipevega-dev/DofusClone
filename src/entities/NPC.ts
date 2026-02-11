/**
 * NPC.js - Entidad de NPC con sistema de diálogos
 * NPCs pueden tener diálogos, misiones y tienda
 */

import type Phaser from 'phaser';
import type { NPCConfig, DialogueTree } from '../types/index.js';

type WorldSceneLike = Phaser.Scene & {
    player?: any;
    dialogueSystem?: any;
    shopSystem?: any;
};

export class NPC {
    scene: WorldSceneLike;
    map: any;
    gridX: number;
    gridY: number;
    id: string;
    name: string;
    type: 'villager' | 'merchant' | 'quest' | 'info';
    color: number;
    icon: string;
    dialogues: string[];
    dialogueTree: DialogueTree | null;
    currentDialogueId: string;
    currentDialogueIndex: number;
    shopItems: string[];
    quest: any;
    hasInteracted: boolean;
    graphics: Phaser.GameObjects.Graphics | null;
    nameTag: Phaser.GameObjects.Text | null;
    interactionIcon: Phaser.GameObjects.Text | null;
    hitZone: Phaser.GameObjects.Zone | null;

    constructor(scene: WorldSceneLike, map: any, gridX: number, gridY: number, config: NPCConfig = {}) {
        this.scene = scene;
        this.map = map;
        this.gridX = gridX;
        this.gridY = gridY;

        // Identificación
        this.id = config.id || 'npc_' + Date.now();
        this.name = config.name || 'Aldeano';
        this.type = config.type || 'villager'; // villager, merchant, quest

        // Visual
        this.color = config.color || 0x44aa44;
        this.icon = config.icon || '👤';

        // Diálogos (Soporte Legacy y Tree)
        this.dialogues = config.dialogues || []; // Legacy Array
        this.dialogueTree = config.dialogueTree || null; // New Tree System
        this.currentDialogueId = config.startDialogueId || 'start';
        this.currentDialogueIndex = 0; // Legacy index

        // Tienda (si es merchant)
        this.shopItems = config.shopItems || [];

        // Misiones (si es quest)
        this.quest = config.quest || null;

        // Estado
        this.hasInteracted = false;

        // Visual
        this.graphics = null;
        this.nameTag = null;
        this.interactionIcon = null;

        this.createVisual();
    }

    /**
     * Crea el visual del NPC
     */
    createVisual(): void {
        const { x: isoX, y: isoY } = this.map.cartesianToIsometric(this.gridX, this.gridY);

        this.graphics = this.scene.add.graphics();
        this.graphics.setPosition(isoX, isoY);

        // Sombra
        this.graphics.fillStyle(0x000000, 0.3);
        this.graphics.fillEllipse(0, 4, 22, 7);

        // Cuerpo según tipo
        const color = this.getTypeColor();
        this.graphics.fillStyle(color, 1);
        this.graphics.fillEllipse(0, -12, 18, 26);

        // Cabeza
        this.graphics.fillStyle(0xffddaa, 1);
        this.graphics.fillCircle(0, -30, 9);

        // Ojos
        this.graphics.fillStyle(0x222222, 1);
        this.graphics.fillCircle(-3, -31, 1.5);
        this.graphics.fillCircle(3, -31, 1.5);

        // Boca (sonrisa)
        this.graphics.lineStyle(1, 0x222222, 1);
        this.graphics.beginPath();
        this.graphics.arc(0, -28, 4, 0.2, Math.PI - 0.2);
        this.graphics.strokePath();

        // Indicador según tipo
        if (this.type === 'merchant') {
            // Bolsa de monedas
            this.graphics.fillStyle(0xffcc00, 1);
            this.graphics.fillCircle(8, -8, 5);
        } else if (this.type === 'quest' || (this.dialogueTree && !this.hasInteracted)) {
            // Exclamación para Quest o Nuevos Diálogos Importantes
            this.interactionIcon = this.scene.add.text(isoX, isoY - 50, '❗', {
                fontSize: '16px'
            }).setOrigin(0.5);

            // Animación
            this.scene.tweens.add({
                targets: this.interactionIcon,
                y: isoY - 55,
                duration: 500,
                yoyo: true,
                repeat: -1
            });
        }

        // Nombre
        this.nameTag = this.scene.add.text(isoX, isoY - 45, this.name, {
            fontSize: '11px',
            color: '#ffffff',
            backgroundColor: '#333333',
            padding: { x: 4, y: 2 }
        }).setOrigin(0.5).setAlpha(0);

        // Depth
        this.updateDepth();

        // Interactivo
        this.hitZone = this.scene.add.zone(isoX, isoY - 15, 40, 50)
            .setInteractive({ useHandCursor: true });

        this.hitZone.on('pointerover', () => this.onHover());
        this.hitZone.on('pointerout', () => this.onHoverEnd());
        this.hitZone.on('pointerdown', () => this.onClick());
    }

    getTypeColor(): number {
        switch (this.type) {
            case 'merchant': return 0x886644;
            case 'quest': return 0x4466aa;
            default: return this.color;
        }
    }

    updateDepth(): void {
        const { y: isoY } = this.map.cartesianToIsometric(this.gridX, this.gridY);
        this.graphics.setDepth(isoY + 1);
        this.nameTag.setDepth(isoY + 2);
        if (this.interactionIcon) {
            this.interactionIcon.setDepth(isoY + 3);
        }
    }

    onHover(): void {
        this.nameTag.setAlpha(1);

        this.scene.tweens.add({
            targets: this.graphics,
            scaleX: 1.1,
            scaleY: 1.1,
            duration: 100
        });
    }

    onHoverEnd(): void {
        this.nameTag.setAlpha(0);

        this.scene.tweens.add({
            targets: this.graphics,
            scaleX: 1,
            scaleY: 1,
            duration: 100
        });
    }

    onClick(): void {
        // Verificar distancia al jugador
        const player = this.scene.player;
        const dist = Math.abs(player.gridX - this.gridX) + Math.abs(player.gridY - this.gridY);

        if (dist > 2) {
            // Muy lejos, mostrar mensaje
            this.showFloatingText('(Acércate más)');
            return;
        }

        // Iniciar interacción según tipo
        switch (this.type) {
            case 'merchant':
                this.openShop();
                break;
            case 'quest':
                this.showQuestDialogue();
                break;
            default:
                this.showDialogue();
        }
    }

    /**
     * Muestra diálogo
     */
    showDialogue(nodeId: string | null = null): void {
        // 1. Prioridad: Dialogue Tree
        if (this.dialogueTree) {
            const id = nodeId || this.currentDialogueId;
            const node = this.dialogueTree[id];

            if (node) {
                this.scene.dialogueSystem?.show(this, node, true); // true = isTreeNode

                // Si llegamos a un nodo final sin respuestas y sin acción siguiente,
                // tal vez queramos reiniciar el árbol para la próxima vez o mantenerlo en el final.
                // Por ahora, actualizamos el ID actual si no es un nodo temporal.
                if (!node.temporary) {
                    this.currentDialogueId = id;
                }

                this.hasInteracted = true;
                if (this.interactionIcon) {
                    this.interactionIcon.destroy();
                    this.interactionIcon = null;
                }
                return;
            }
        }

        // 2. Fallback: Legacy Array System
        const dialogue = this.dialogues[this.currentDialogueIndex];
        if (!dialogue) return;

        this.scene.dialogueSystem?.show(this, dialogue);

        // Siguiente diálogo para próxima vez
        this.currentDialogueIndex = (this.currentDialogueIndex + 1) % this.dialogues.length;
        this.hasInteracted = true;
    }

    /**
     * Muestra diálogo de misión
     */
    showQuestDialogue(): void {
        if (!this.quest) {
            this.showDialogue();
            return;
        }

        // Lógica de misión simplificada
        if (!this.quest.started) {
            this.scene.dialogueSystem?.show(this, {
                text: this.quest.description,
                responses: [
                    { text: 'Aceptar misión', action: () => this.acceptQuest() },
                    { text: 'Tal vez después', action: () => { } }
                ]
            });
        } else if (this.quest.completed) {
            this.scene.dialogueSystem?.show(this, {
                text: '¡Gracias por tu ayuda!',
                responses: []
            });
        } else {
            this.scene.dialogueSystem?.show(this, {
                text: this.quest.inProgressText || 'Aún no has completado la misión.',
                responses: []
            });
        }
    }

    acceptQuest(): void {
        if (this.quest) {
            this.quest.started = true;
            // Cambiar icono
            if (this.interactionIcon) {
                this.interactionIcon.setText('❓');
            }
        }
    }

    /**
     * Abre tienda
     */
    openShop(): void {
        this.scene.shopSystem?.open(this);
    }

    showFloatingText(text: string): void {
        const { x: isoX, y: isoY } = this.map.cartesianToIsometric(this.gridX, this.gridY);

        const floatText = this.scene.add.text(isoX, isoY - 40, text, {
            fontSize: '12px',
            color: '#888888',
            fontStyle: 'italic'
        }).setOrigin(0.5).setDepth(2000);

        this.scene.tweens.add({
            targets: floatText,
            y: isoY - 60,
            alpha: 0,
            duration: 1500,
            onComplete: () => floatText.destroy()
        });
    }

    destroy(): void {
        this.graphics.destroy();
        this.nameTag.destroy();
        this.hitZone.destroy();
        if (this.interactionIcon) {
            this.interactionIcon.destroy();
        }
    }
}
