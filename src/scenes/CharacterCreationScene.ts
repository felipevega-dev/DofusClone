import Phaser from 'phaser';
import type { ClassName } from '../types/index.js';
import { firebaseService } from '../services/FirebaseService.js';
import { getInitialSpellIds } from '../data/ClassSpells.js';

export class CharacterCreationScene extends Phaser.Scene {
    overlay: HTMLElement | null;
    msg: HTMLElement | null;

    constructor() {
        super({ key: 'CharacterCreationScene' });
    }

    create() {
        this.add.text(this.scale.width / 2, 80, 'Create Character', {
            fontSize: '40px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        // Handle DOM Overlay
        this.overlay = document.getElementById('char-creation-overlay');
        this.msg = document.getElementById('char-msg');

        if (this.overlay) {
            this.overlay.style.display = 'flex';
            // Add visible class next frame for animation
            setTimeout(() => this.overlay.classList.add('visible'), 10);
        }

        this.bindEvents();
    }

    bindEvents() {
        const createBtn = document.getElementById('create-char-btn') as HTMLButtonElement | null;
        const cancelBtn = document.getElementById('cancel-create-btn') as HTMLButtonElement | null;

        if (!createBtn || !cancelBtn) return;

        // Remove old listeners to avoid duplicates if scene restarts (though better to handle cleanup)
        createBtn.onclick = null;
        cancelBtn.onclick = null;

        createBtn.onclick = async () => {
            const nameInput = document.getElementById('char-name') as HTMLInputElement | null;
            const classInput = document.getElementById('char-class') as HTMLInputElement | null;
            const name = nameInput ? nameInput.value : '';
            const cls = (classInput ? classInput.value : 'Warrior') as ClassName;

            if (!name) {
                this.showMessage('Please enter a name', 'red');
                return;
            }

            this.showMessage('Creating...', 'blue');

            // Obtener hechizos iniciales para esta clase
            const initialSpells = getInitialSpellIds(cls);

            const result = await firebaseService.createCharacter({
                name: name,
                class: cls,
                race: cls, // Legacy support for older flows
                level: 1,
                xp: 0,
                spellIds: initialSpells,
                spellPoints: 0,
                spellLevels: initialSpells.reduce((acc, id) => {
                    acc[id] = 1;
                    return acc;
                }, {} as Record<string, number>),
                stats: this.getInitialStats(cls)
            });

            if (result.success) {
                this.showMessage('Success!', 'green');

                // Disable button to prevent double clicks
                createBtn.disabled = true;

                this.time.delayedCall(1000, () => {
                    // Hide overlay manually before changing scene
                    this.closeOverlay();

                    // Small delay to allow fade out
                    this.time.delayedCall(300, () => {
                        this.scene.start('CharacterSelectionScene');
                    });
                });
            } else {
                this.showMessage('Error: ' + result.error, 'red');
            }
        };

        cancelBtn.onclick = () => {
            this.scene.start('CharacterSelectionScene');
        };
    }

    getInitialStats(cls) {
        // Stats completos incluyendo características para el sistema de combate
        const baseStats = {
            level: 1,
            vit: 50,
            pa: 6,
            pm: 3,
            currentPA: 6,
            currentPM: 3,
            hp: 50,
            maxHp: 50,
            characteristicPoints: 0,
            characteristics: {
                str: 5,
                int: 5,
                agi: 5,
                cha: 5,
                wis: 5
            }
        };

        // Modificar según clase
        if (cls === 'Warrior') {
            baseStats.vit = 60;
            baseStats.hp = 60;
            baseStats.maxHp = 60;
            baseStats.characteristics.str = 15;
            baseStats.characteristics.int = 2;
            baseStats.characteristics.agi = 5;
        } else if (cls === 'Mage') {
            baseStats.vit = 45;
            baseStats.hp = 45;
            baseStats.maxHp = 45;
            baseStats.characteristics.str = 2;
            baseStats.characteristics.int = 15;
            baseStats.characteristics.wis = 10;
        } else if (cls === 'Archer') {
            baseStats.vit = 50;
            baseStats.hp = 50;
            baseStats.maxHp = 50;
            baseStats.characteristics.str = 5;
            baseStats.characteristics.agi = 15;
            baseStats.characteristics.cha = 8;
        }

        return baseStats;
    }

    showMessage(text, color) {
        if (this.msg) {
            this.msg.textContent = text;
            this.msg.style.color = color;
        }
    }

    closeOverlay() {
        if (this.overlay) {
            this.overlay.classList.remove('visible');
            return new Promise<void>(resolve => {
                setTimeout(() => {
                    if (this.overlay) this.overlay.style.display = 'none';
                    resolve();
                }, 300);
            });
        }
        return Promise.resolve();
    }

    shutdown() {
        // Ensure overlay is hidden if scene is stopped abruptly
        if (this.overlay && this.overlay.style.display !== 'none') {
            this.overlay.style.display = 'none';
            this.overlay.classList.remove('visible');
        }
    }
}
