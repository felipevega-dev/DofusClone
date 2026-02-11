/**
 * DialogueSystem.js - Sistema de diálogos para NPCs
 * Soporta diálogos lineales (legacy) y árboles de diálogo con respuestas
 */

import type Phaser from 'phaser';
import type { DialogueNode, DialogueResponse } from '../types/index.js';

export class DialogueSystem {
    scene: Phaser.Scene;
    isVisible: boolean;
    currentNPC: any;
    currentDialogueNode: DialogueNode | null;
    isTreeNode: boolean;
    container: Phaser.GameObjects.Container | null;
    boxWidth: number;
    boxHeight: number;
    npcNameText: Phaser.GameObjects.Text;
    dialogueText: Phaser.GameObjects.Text;
    responsesContainer: Phaser.GameObjects.Container;
    continueBtn: Phaser.GameObjects.Text;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;
        this.isVisible = false;
        this.currentNPC = null;
        this.currentDialogueNode = null;
        this.isTreeNode = false;

        this.container = null;
        this.boxWidth = 0;
        this.boxHeight = 0;
    }

    create(): void {
        const { width, height } = this.scene.scale;

        this.container = this.scene.add.container(width / 2, 90);
        this.container.setDepth(3500);
        this.container.setScrollFactor(0);
        this.container.setVisible(false);

        // Caja de diálogo
        const boxWidth = 360;
        const boxHeight = 120;
        this.boxWidth = boxWidth;
        this.boxHeight = boxHeight;

        const box = this.scene.add.graphics();
        box.fillStyle(0x171a22, 0.92);
        box.fillRoundedRect(-boxWidth / 2, -boxHeight / 2, boxWidth, boxHeight, 10);
        box.lineStyle(2, 0xd2b673, 1);
        box.strokeRoundedRect(-boxWidth / 2, -boxHeight / 2, boxWidth, boxHeight, 10);
        this.container.add(box);

        // Nombre del NPC
        this.npcNameText = this.scene.add.text(-boxWidth / 2 + 20, -boxHeight / 2 + 10, '', {
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#f4d38a'
        });
        this.container.add(this.npcNameText);

        // Texto del diálogo
        this.dialogueText = this.scene.add.text(-boxWidth / 2 + 20, -boxHeight / 2 + 34, '', {
            fontSize: '12px',
            color: '#e8e8e8',
            wordWrap: { width: boxWidth - 40 },
            lineSpacing: 2
        });
        this.container.add(this.dialogueText);

        // Contenedor de respuestas
        this.responsesContainer = this.scene.add.container(0, boxHeight / 2 - 18);
        this.container.add(this.responsesContainer);

        // Botón continuar (para diálogos sin respuestas, o next automático)
        this.continueBtn = this.scene.add.text(boxWidth / 2 - 22, boxHeight / 2 - 18, '▶', {
            fontSize: '16px',
            color: '#c9c9c9'
        }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });

        this.continueBtn.on('pointerdown', () => this.handleContinue());
        this.container.add(this.continueBtn);
    }

    show(npc: any, dialogue: DialogueNode, isTreeNode: boolean = false): void {
        this.currentNPC = npc;
        this.currentDialogueNode = dialogue;
        this.isTreeNode = isTreeNode;

        if (npc?.map && this.container) {
            const { width, height } = this.scene.scale;
            const camera = this.scene.cameras?.main;
            const npcIso = npc.map.cartesianToIsometric(npc.gridX, npc.gridY);
            const offsetY = 70;

            const screenX = camera ? npcIso.x - camera.scrollX : npcIso.x;
            const screenY = camera ? npcIso.y - camera.scrollY : npcIso.y;

            let targetX = screenX;
            let targetY = screenY - offsetY;

            const halfW = (this.boxWidth || 360) / 2;
            const halfH = (this.boxHeight || 90) / 2;
            const pad = 10;

            targetX = Math.max(pad + halfW, Math.min(width - pad - halfW, targetX));
            targetY = Math.max(pad + halfH, Math.min(height - pad - halfH, targetY));

            this.container.setPosition(targetX, targetY);
        }

        this.npcNameText.setText(npc.name);
        this.dialogueText.setText(dialogue.text);

        // Limpiar respuestas anteriores
        this.responsesContainer.removeAll(true);

        // Ejecutar acción al mostrar (si existe)
        if (dialogue.onEnter) {
            dialogue.onEnter(this.scene);
        }

        if (dialogue.responses && dialogue.responses.length > 0) {
            this.continueBtn.setVisible(false);

            dialogue.responses.forEach((response, i) => {
                const btn = this.scene.add.text(0, i * 30 - (dialogue.responses.length - 1) * 15,
                    `> ${response.text}`, {
                    fontSize: '13px',
                    color: '#88aaff'
                }).setOrigin(0.5).setInteractive({ useHandCursor: true });

                btn.on('pointerover', () => btn.setColor('#aaccff'));
                btn.on('pointerout', () => btn.setColor('#88aaff'));
                btn.on('pointerdown', () => {
                    this.handleResponse(response);
                });

                this.responsesContainer.add(btn);
            });
        } else {
            // Si hay un "next" automático definido en el nodo, el botón continue lo activará
            this.continueBtn.setVisible(true);
        }

        this.container.setVisible(true);
        this.isVisible = true;
        this.scene.events.emit('ui-panel-opened');
    }

    handleResponse(response: DialogueResponse): void {
        // Ejecutar acción
        if (response.action) {
            if (typeof response.action === 'function') {
                response.action();
            } else if (typeof response.action === 'string') {
                // Posiblemente un nombre de evento o manejador global
                console.log('Action string:', response.action);
            }
        }

        // Navegar al siguiente nodo
        if (this.isTreeNode && response.next) {
            if (response.next === 'close') {
                this.close();
            } else {
                this.currentNPC.showDialogue(response.next);
            }
        } else {
            this.close();
        }
    }

    handleContinue(): void {
        if (this.isTreeNode && this.currentDialogueNode.next) {
            const nextId = this.currentDialogueNode.next;
            if (nextId === 'close') {
                this.close();
            } else {
                this.currentNPC.showDialogue(nextId);
            }
        } else {
            this.close();
        }
    }

    close(): void {
        this.container.setVisible(false);
        this.isVisible = false;

        // Ejecutar acción al cerrar (si existe)
        if (this.currentDialogueNode && this.currentDialogueNode.onExit) {
            this.currentDialogueNode.onExit(this.scene);
        }

        this.currentNPC = null;
        this.currentDialogueNode = null;
        this.scene.events.emit('ui-panel-closed');
    }
}
