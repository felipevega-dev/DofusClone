import Phaser from 'phaser';
import { firebaseService } from '../services/FirebaseService.js';

export class ServerSelectionScene extends Phaser.Scene {
    constructor() {
        super({ key: 'ServerSelectionScene' });
    }

    create() {
        this.add.text(this.scale.width / 2, 80, 'Select Server', {
            fontSize: '40px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        // Server Container
        const serverContainer = this.add.container(this.scale.width / 2, 200);

        // Server BG
        const bg = this.add.rectangle(0, 0, 400, 80, 0x000000, 0.6)
            .setStrokeStyle(2, 0x4a4a6a)
            .setInteractive({ useHandCursor: true });

        // Server Name
        const nameText = this.add.text(-180, 0, 'Ignis [PvP]', {
            fontSize: '24px',
            color: '#00ff00'
        }).setOrigin(0, 0.5);

        // Server Status
        const statusText = this.add.text(180, 0, 'Online', {
            fontSize: '18px',
            color: '#00ff00'
        }).setOrigin(1, 0.5);

        serverContainer.add([bg, nameText, statusText]);

        // Hover Effect
        bg.on('pointerover', () => {
            bg.setFillStyle(0x2d2d44, 0.8);
            bg.setStrokeStyle(2, 0x00ffff);
        });

        bg.on('pointerout', () => {
            bg.setFillStyle(0x000000, 0.6);
            bg.setStrokeStyle(2, 0x4a4a6a);
        });

        // Click Event
        bg.on('pointerdown', () => {
            this.scene.start('CharacterSelectionScene');
        });

        // Back Button
        const backBtn = this.add.text(this.scale.width / 2, this.scale.height - 100, 'Logout', {
            fontSize: '24px',
            color: '#aaaaaa'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        backBtn.on('pointerover', () => backBtn.setColor('#ffffff'));
        backBtn.on('pointerout', () => backBtn.setColor('#aaaaaa'));
        backBtn.on('pointerdown', async () => {
            await firebaseService.logout();
            localStorage.removeItem('tactical_rpg_last_char_id');
            this.scene.start('LoginScene');
        });
    }
}
