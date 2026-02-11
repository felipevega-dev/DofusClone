/**
 * MissionPanel.js - Panel de Misiones
 */

import type Phaser from 'phaser';
import { Theme } from '../styles/theme.js';
import { UIBase } from './components/UIBase.js';

export class MissionPanel extends UIBase {
    missionListContainer: Phaser.GameObjects.Container | null;
    detailsContainer: Phaser.GameObjects.Container | null;
    missions: any[];
    selectedMission: any;

    constructor(scene) {
        super(scene);
        this.missionListContainer = null;
        this.detailsContainer = null;

        // Dummy Data - In a real game this would come from a MissionManager
        this.missions = [
            {
                id: 1,
                title: "El Inicio del Viaje",
                status: "active",
                description: "Habla con el anciano del pueblo para aprender sobre tu destino.",
                rewards: "100 XP, 50 Kamas",
                step: "Ve a la plaza central."
            },
            {
                id: 2,
                title: "Caza de Jalató",
                status: "active",
                description: "Los jabalíes están arruinando los cultivos. Elimina a 5 de ellos.",
                rewards: "250 XP, Sombrero de Aventurero",
                step: "Jalatós derrotados: 2/5"
            },
            {
                id: 3,
                title: "Recolección de Trigo",
                status: "completed",
                description: "Consigue 10 unidades de trigo para el panadero.",
                rewards: "50 XP, 10 Panes",
                step: "Completada."
            }
        ];

        this.selectedMission = this.missions[0];
    }

    create() {
        const { width, height } = this.scene.scale;
        const panelWidth = 700;
        const panelHeight = 500;

        // Init UIBase
        this.init(width / 2, height / 2, panelWidth, panelHeight, 'MISIONES');

        // Content Layout (2 Columns)
        // Left: List (30% width)
        // Right: Details (70% width)
        const contentY = -panelHeight / 2 + 60;
        const colSplitX = -panelWidth / 2 + 220;

        // Separator Line
        const separator = this.scene.add.graphics();
        separator.lineStyle(2, Theme.hex(Theme.colors.border), 0.5);
        separator.beginPath();
        separator.moveTo(colSplitX, contentY);
        separator.lineTo(colSplitX, panelHeight / 2 - 20);
        separator.strokePath();
        this.container.add(separator);

        // Sections
        this.createMissionList(-panelWidth / 2 + 10, contentY, 200, panelHeight - 80);
        this.createMissionDetails(colSplitX + 10, contentY, panelWidth - 240, panelHeight - 80);

        // Initial Draw
        this.updateList();
        this.updateDetails();
    }

    createMissionList(x, y, width, height) {
        this.missionListContainer = this.scene.add.container(x, y);
        this.container.add(this.missionListContainer);
    }

    createMissionDetails(x, y, width, height) {
        this.detailsContainer = this.scene.add.container(x, y);
        this.container.add(this.detailsContainer);
    }

    updateList() {
        this.missionListContainer.removeAll(true);

        const btnHeight = 50;
        this.missions.forEach((mission, index) => {
            const btnY = index * (btnHeight + 5);

            // Selection Highlight
            const isSelected = this.selectedMission && this.selectedMission.id === mission.id;

            const bg = this.scene.add.graphics();
            if (isSelected) {
                bg.fillStyle(Theme.hex(Theme.colors.panelBgDark), 0.1);
            } else {
                bg.fillStyle(0x000000, 0.02);
            }
            bg.fillRoundedRect(0, btnY, 200, btnHeight, 6);

            // Interactive Area
            const zone = this.scene.add.zone(100, btnY + btnHeight / 2, 200, btnHeight).setInteractive({ useHandCursor: true });
            zone.on('pointerdown', () => {
                this.selectedMission = mission;
                this.updateList(); // Refresh for highlight
                this.updateDetails();
            });

            // Text
            const statusColor = mission.status === 'active' ? Theme.colors.xp : Theme.colors.textSecondary;
            const titleStyle = Theme.getTextStyle('body', {
                fontStyle: isSelected ? 'bold' : 'normal',
                wordWrap: { width: 180 }
            });

            const title = this.scene.add.text(10, btnY + 10, mission.title, titleStyle);
            const status = this.scene.add.text(10, btnY + 30, mission.status === 'active' ? 'En curso' : 'Completada', {
                fontSize: '11px', color: statusColor
            });

            this.missionListContainer.add([bg, zone, title, status]);
        });
    }

    updateDetails() {
        this.detailsContainer.removeAll(true);

        if (!this.selectedMission) {
            const noSel = this.scene.add.text(0, 0, 'Selecciona una misión', Theme.getTextStyle('header'));
            this.detailsContainer.add(noSel);
            return;
        }

        const m = this.selectedMission;

        // Title
        const title = this.scene.add.text(0, 0, m.title, Theme.getTextStyle('title', { color: Theme.colors.textPrimary, fontSize: '24px' }));

        // Status Badge
        const statusColor = m.status === 'active' ? Theme.hex(Theme.colors.xp) : Theme.hex(Theme.colors.common); // Using common for completed/gray
        const statusBg = this.scene.add.graphics();
        statusBg.fillStyle(statusColor, 1);
        statusBg.fillRoundedRect(0, 35, 100, 24, 12);

        const statusText = this.scene.add.text(50, 47, m.status === 'active' ? 'EN CURSO' : 'COMPLETADA', {
            fontSize: '12px', color: '#fff', fontStyle: 'bold'
        }).setOrigin(0.5);

        // Description Box
        const descBg = this.scene.add.graphics();
        descBg.fillStyle(0xffffff, 0.4);
        descBg.fillRoundedRect(0, 70, 450, 80, 8);

        const descLabel = this.scene.add.text(10, 80, 'Descripción:', Theme.getTextStyle('small', { fontStyle: 'bold' }));
        const descText = this.scene.add.text(10, 100, m.description, Theme.getTextStyle('body', { wordWrap: { width: 430 } }));

        // Steps/Objectives
        const stepBg = this.scene.add.graphics();
        stepBg.fillStyle(0xffffff, 0.4);
        stepBg.fillRoundedRect(0, 160, 450, 80, 8);

        const stepLabel = this.scene.add.text(10, 170, 'Objetivo Actual:', Theme.getTextStyle('small', { fontStyle: 'bold' }));
        const stepText = this.scene.add.text(10, 190, `• ${m.step}`, Theme.getTextStyle('body', { fontStyle: 'italic', wordWrap: { width: 430 } }));

        // Rewards
        const rewardBg = this.scene.add.graphics();
        rewardBg.fillStyle(Theme.hex(Theme.colors.panelBgLight), 1);
        rewardBg.lineStyle(1, Theme.hex(Theme.colors.rare), 1);
        rewardBg.fillRoundedRect(0, 250, 450, 60, 8);
        rewardBg.strokeRoundedRect(0, 250, 450, 60, 8);

        const rewardLabel = this.scene.add.text(10, 260, 'Recompensas:', Theme.getTextStyle('small', { fontStyle: 'bold', color: Theme.colors.textHighlight }));
        const rewardText = this.scene.add.text(10, 280, m.rewards, Theme.getTextStyle('body'));

        this.detailsContainer.add([
            title,
            statusBg, statusText,
            descBg, descLabel, descText,
            stepBg, stepLabel, stepText,
            rewardBg, rewardLabel, rewardText
        ]);
    }
}
