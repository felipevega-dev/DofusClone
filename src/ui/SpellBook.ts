/**
 * SpellBook.js - Libro de hechizos estilo Dofus Rediseñado
 * Diseño moderno con grid de hechizos, barra rápida expandida y descripciones detalladas
 */

import { WarriorSpells, MageSpells, ArcherSpells, SpellUnlockLevels } from '../data/ClassSpells.js';
import { Theme } from '../styles/theme.js';

export class SpellBook {
    scene: any;
    isVisible: boolean;
    player: any;
    container: any;
    equippedSpells: any[];
    selectedSpellId: string | null;
    selectedSpellUnlocked: boolean;
    spellCards: any[];
    slotElements: any[];
    classSpells: any[];
    scrollContainer: any;
    maskGraphics: any;
    maskShape: any;
    descriptionContainer: any;
        minScrollY: number;
        maxScrollY: number;
        currentScrollY: number;
    panelBGColor: number;
    borderColor: number;
    detailPlaceholder: any;
    detailContent: any;
    detailContainer: any;
    dIcon: any;
    dName: any;
    dCost: any;
    dLore: any;
    dStats: any;
    dReqLevel: any;
    dRange: any;
    dLevels: any;
    dEffectsTitle: any;
    dEffects: any;
    dOtherTitle: any;
    dOther: any;
    detailLevelButtons: Phaser.GameObjects.Text[];
    detailLevelLabel: Phaser.GameObjects.Text | null;
    detailEffectsNormalTab: Phaser.GameObjects.Text | null;
    detailEffectsCritTab: Phaser.GameObjects.Text | null;
    selectedDetailLevel: number;
    showCritPreview: boolean;
    quickBarSlotSize: number;
    dragSlotIndex: number;
    dragIcon: Phaser.GameObjects.Text | null;
    isDraggingQuickBar: boolean;
    spellPointsText: Phaser.GameObjects.Text | null;
    listHeaderText: Phaser.GameObjects.Text | null;
    spellUnlockLevels: Record<string, number>;

    constructor(scene) {
        this.scene = scene;
        this.isVisible = false;
        this.player = null;
        this.container = null;

        // Ahora 10 slots para hechizos en barra rápida
        this.equippedSpells = new Array(10).fill(null);
        this.selectedSpellId = null;
        this.selectedSpellUnlocked = true;

        this.spellCards = [];
        this.slotElements = [];
        this.classSpells = [];

        // Scroll
        this.scrollContainer = null;
        this.maskGraphics = null;

        // Descripción dinámica
        this.descriptionContainer = null;

        // Colores Tema
        this.panelBGColor = 0xc8be9c;
        this.borderColor = 0x5d4037;

        // Quick bar drag
        this.quickBarSlotSize = 50;
        this.dragSlotIndex = -1;
        this.dragIcon = null;
        this.isDraggingQuickBar = false;
        this.spellPointsText = null;
        this.listHeaderText = null;
        this.spellUnlockLevels = {};
        this.detailLevelButtons = [];
        this.detailLevelLabel = null;
        this.detailEffectsNormalTab = null;
        this.detailEffectsCritTab = null;
        this.selectedDetailLevel = 1;
        this.showCritPreview = false;
    }

    create(player) {
        this.player = player;
        this.loadClassSpells();

        // Cargar hechizos equipados si existen
        if (this.player.spellIds && this.player.spellIds.length > 0) {
            for (let i = 0; i < 10; i++) {
                if (i < this.player.spellIds.length) {
                    this.equippedSpells[i] = this.player.spellIds[i];
                }
            }
        }

        this.ensureEquippedSpells();

        this.scene.events.on('spell-points-changed', () => {
            this.updateSpellPointsText();
            this.refreshSpellCards();
        });

        const { width, height } = this.scene.scale;

        // Panel más ancho para el estilo "libro abierto"
        const panelWidth = 950;
        const panelHeight = 700;

        this.container = this.scene.add.container(width / 2, height / 2);
        this.container.setDepth(3000);
        this.container.setVisible(false);

        // Overlay
        const overlay = this.scene.add.graphics();
        overlay.fillStyle(0x000000, 0.6);
        overlay.fillRect(-width, -height, width * 2, height * 2);
        this.container.add(overlay);

        // Panel principal (Fondo libro)
        const panel = this.scene.add.graphics();
        panel.fillStyle(this.panelBGColor, 1);
        panel.fillRoundedRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 12);
        panel.lineStyle(4, this.borderColor, 1);
        panel.strokeRoundedRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 12);
        this.container.add(panel);

        // Decoración central (lomo del libro)
        const spine = this.scene.add.graphics();
        spine.fillStyle(this.borderColor, 0.2);
        spine.fillRect(-2, -panelHeight / 2 + 50, 4, panelHeight - 150);
        this.container.add(spine);


        // ===== PÁGINA IZQUIERDA: DETALLE HECHIZO =====
        this.createSpellDetailSection(-panelWidth / 2 + 30, -panelHeight / 2 + 70, panelWidth / 2 - 60, panelHeight - 200);

        // ===== PÁGINA DERECHA: LISTA DE HECHIZOS (SCROLL) =====
        this.createSpellListSection(30, -panelHeight / 2 + 70, panelWidth / 2 - 60, panelHeight - 200);

        // ===== BARRA RÁPIDA (ABAJO) =====
        this.createQuickBar(0, panelHeight / 2 - 60);

        // Botón cerrar
        const closeBtn = this.scene.add.text(panelWidth / 2 - 25, -panelHeight / 2 + 20, '✕', {
            fontSize: '24px',
            color: '#fff',
            fontStyle: 'bold'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        closeBtn.on('pointerdown', () => this.hide());
        this.container.add(closeBtn);

        // Input de rueda del mouse para scroll global
        this.scene.input.on('wheel', (pointer, gameObjects, deltaX, deltaY, deltaZ) => {
            if (this.isVisible) {
                this.handleScroll(deltaY);
            }
        });
    }

    loadClassSpells() {
        switch (this.player.race) {
            case 'Warrior': this.classSpells = WarriorSpells; break;
            case 'Mage': this.classSpells = MageSpells; break;
            case 'Archer': this.classSpells = ArcherSpells; break;
            default: this.classSpells = WarriorSpells;
        }

        this.buildSpellUnlockMap();
    }

    buildSpellUnlockMap() {
        this.spellUnlockLevels = {};
        this.classSpells.forEach((spell, index) => {
            let requiredLevel = 1;
            for (const [lvl, indices] of Object.entries(SpellUnlockLevels)) {
                if (indices.includes(index)) {
                    requiredLevel = parseInt(lvl);
                    break;
                }
            }
            this.spellUnlockLevels[spell.id] = requiredLevel;
        });
    }

    getUnlockedSpellIds(): string[] {
        const playerLevel = this.player?.stats?.level || 1;
        const unlockedIndices: number[] = [];

        for (const [unlockLevel, indices] of Object.entries(SpellUnlockLevels)) {
            if (playerLevel >= parseInt(unlockLevel)) {
                unlockedIndices.push(...indices);
            }
        }

        return unlockedIndices
            .map(i => this.classSpells[i]?.id)
            .filter(id => id !== undefined) as string[];
    }

    ensureEquippedSpells() {
        const unlockedIds = this.getUnlockedSpellIds();
        const equippedSet = new Set(this.equippedSpells.filter(id => !!id));

        for (const id of unlockedIds) {
            if (equippedSet.has(id)) continue;
            const emptyIndex = this.equippedSpells.findIndex(slotId => !slotId);
            if (emptyIndex === -1) break;
            this.equippedSpells[emptyIndex] = id;
            equippedSet.add(id);
        }

        if (!this.player.spellLevels) this.player.spellLevels = {};
        for (const id of unlockedIds) {
            if (!this.player.spellLevels[id]) {
                this.player.spellLevels[id] = 1;
            }
        }

        this.player.spellIds = this.equippedSpells.filter(id => !!id);
        this.scene.events.emit('spells-changed', this.getEquippedSpells());
    }

    createSpellListSection(x, y, w, h) {
        const headerBg = this.scene.add.graphics();
        headerBg.fillStyle(0x6d5b47, 1);
        headerBg.fillRoundedRect(x, y - 38, w, 36, 6);
        this.container.add(headerBg);

        this.listHeaderText = this.scene.add.text(x + 10, y - 20, `Tus hechizos - ${this.player.name}`, {
            fontSize: '14px', color: '#ffffff', fontStyle: 'bold'
        }).setOrigin(0, 0.5);
        this.container.add(this.listHeaderText);

        const capitalLabel = this.scene.add.text(x + w - 150, y - 20, 'Capital hechizos', {
            fontSize: '12px', color: '#e6dec7'
        }).setOrigin(0, 0.5);
        this.container.add(capitalLabel);

        this.spellPointsText = this.scene.add.text(x + w - 20, y - 20, '', {
            fontSize: '16px', color: '#ffecb3', fontStyle: 'bold'
        }).setOrigin(1, 0.5);
        this.container.add(this.spellPointsText);
        this.updateSpellPointsText();

        const colBg = this.scene.add.graphics();
        colBg.fillStyle(0x4f4438, 1);
        colBg.fillRect(x, y, w, 24);
        this.container.add(colBg);

        const colName = this.scene.add.text(x + 10, y + 12, 'Nombre', {
            fontSize: '12px', color: '#ffffff', fontStyle: 'bold'
        }).setOrigin(0, 0.5);
        this.container.add(colName);

        const colLevel = this.scene.add.text(x + w - 60, y + 12, 'Nivel', {
            fontSize: '12px', color: '#ffffff', fontStyle: 'bold'
        }).setOrigin(0.5, 0.5);
        this.container.add(colLevel);

        // 1. ZONA DE SCROLL (Drag) - PRIMERO para que esté al fondo y capture drags vacíos
        const scrollZone = this.scene.add.zone(x + w / 2, y + h / 2 + 12, w, h - 24)
            .setInteractive({ useHandCursor: true, draggable: true });
        this.container.add(scrollZone);

        // Fondo del área de scroll
        const bg = this.scene.add.graphics();
        bg.fillStyle(0x000000, 0.05);
        bg.fillRoundedRect(x, y + 24, w, h - 24, 8);
        this.container.add(bg);

        // MÁSCARA
        this.maskShape = this.scene.make.graphics();
        this.maskShape.fillStyle(0xffffff);
        const globalX = (this.scene.scale.width / 2) + x;
        const globalY = (this.scene.scale.height / 2) + y + 24;
        this.maskShape.fillRect(globalX, globalY, w, h);

        const mask = this.maskShape.createGeometryMask();

        // CONTENEDOR DE SCROLL
        this.scrollContainer = this.scene.add.container(0, 0);
        this.container.add(this.scrollContainer);
        this.scrollContainer.setMask(mask);

        // Scroll Logic
        this.minScrollY = 0;
        this.maxScrollY = 0;
        this.currentScrollY = 0;

        scrollZone.on('drag', (pointer, dragX, dragY) => {
            const dy = dragY - scrollZone.y;
            this.handleScroll(dy * -1.5);
            scrollZone.y = y + h / 2; // Reset
        });

        // List Config (single column)
        const cols = 1;
        const spacing = 6;
        const cardWidth = w - 20;
        const cardHeight = 46;
        const gridW = cols * cardWidth + (cols - 1) * spacing;
        const startX = x + (w - gridW) / 2 + cardWidth / 2;
        const startY = y + 24 + cardHeight / 2 + 6;

        // Generar cartas
        this.classSpells.forEach((spell, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);

            const cx = startX + col * (cardWidth + spacing);
            const cy = startY + row * (cardHeight + spacing);

            // Determinar nivel requerido
            const requiredLevel = this.spellUnlockLevels[spell.id] || 1;

            this.createSpellCard(spell, spell.id, cx, cy, cardWidth, cardHeight, requiredLevel);
        });

        // Calcular limites de scroll
        const totalRows = Math.ceil(this.classSpells.length / cols);
        const contentHeight = totalRows * (cardHeight + spacing) + 20;

        if (contentHeight > (h - 24)) {
            this.minScrollY = -(contentHeight - (h - 24));
        } else {
            this.minScrollY = 0;
        }
    }

    handleScroll(deltaY) {
        if (!this.scrollContainer) return;

        this.currentScrollY -= deltaY;

        if (this.currentScrollY > 0) this.currentScrollY = 0;
        if (this.currentScrollY < this.minScrollY) this.currentScrollY = this.minScrollY;

        this.scrollContainer.y = this.currentScrollY;
    }

    createSpellCard(spell, spellId, x, y, width, height, requiredLevel) {
        const cardContainer = this.scene.add.container(x, y);
        const playerLevel = this.player?.stats?.level || 1;
        const isUnlocked = playerLevel >= requiredLevel;
        const spellLevel = this.getSpellLevel(spellId);

        const bg = this.scene.add.graphics();

        const cardState = { isUnlocked };

        const drawCard = (selected) => {
            bg.clear();
            // Fondo
            bg.fillStyle(selected ? 0xfbe9e7 : (cardState.isUnlocked ? 0xd7ccc8 : 0x5d4037), cardState.isUnlocked ? 1 : 0.8);
            bg.fillRoundedRect(-width / 2, -height / 2, width, height, 6);
            // Borde
            bg.lineStyle(selected ? 2 : 1, selected ? 0xe65100 : this.borderColor, 1);
            bg.strokeRoundedRect(-width / 2, -height / 2, width, height, 6);
        };
        drawCard(false);
        cardContainer.add(bg);

        const icon = this.scene.add.text(-width / 2 + 16, 0, spell.icon, { fontSize: '18px' }).setOrigin(0.5);
        icon.setAlpha(isUnlocked ? 1 : 0.45);
        cardContainer.add(icon);

        const name = this.scene.add.text(-width / 2 + 36, -9, spell.name, {
            fontSize: '11px', color: '#3e2723', fontStyle: 'bold',
            wordWrap: { width: width - 140 }
        }).setOrigin(0, 0.5);
        name.setAlpha(isUnlocked ? 1 : 0.45);
        cardContainer.add(name);

        const levelText = this.scene.add.text(width / 2 - 84, -9, `Nivel ${spellLevel || 0}` , {
            fontSize: '11px',
            color: '#3e2723'
        }).setOrigin(0, 0.5);
        levelText.setAlpha(isUnlocked ? 1 : 0.5);
        cardContainer.add(levelText);

        const costText = this.scene.add.text(-width / 2 + 36, 8, `${spell.paCost} PA   ${spell.minRange}-${spell.maxRange} PAL`, {
            fontSize: '10px',
            color: '#5d4037'
        }).setOrigin(0, 0.5);
        costText.setAlpha(isUnlocked ? 1 : 0.45);
        cardContainer.add(costText);

        // Zona interactiva que captura el click pero propaga para el scroll si es drag
        const zone = this.scene.add.zone(0, 0, width, height).setInteractive({ useHandCursor: true });

        zone.on('pointerdown', (pointer) => {
            pointer.event.stopPropagation();
            this.selectSpell(spellId, this.isSpellUnlocked(spellId));
        });
        zone.on('pointerover', () => { if (this.selectedSpellId !== spellId) bg.setAlpha(0.7); });
        zone.on('pointerout', () => { bg.setAlpha(1); });

        cardContainer.add(zone);

        let lockIcon = null;
        let lockLevelText = null;
        if (!isUnlocked) {
            lockIcon = this.scene.add.text(-width / 2 + 16, 0, '🔒', { fontSize: '14px' }).setOrigin(0.5);
            cardContainer.add(lockIcon);
            lockLevelText = this.scene.add.text(-width / 2 + 36, 8, `Nvl ${requiredLevel}`, { fontSize: '10px', color: '#6d4c41' }).setOrigin(0, 0.5);
            cardContainer.add(lockLevelText);
        }

        const buttonSize = 16;
        const buttonRadius = 3;
        const minusX = width / 2 - 30;
        const plusX = width / 2 - 10;

        const drawButtonBg = (bg, active: boolean) => {
            bg.clear();
            bg.fillStyle(0xffa000, active ? 1 : 0.4);
            bg.fillRoundedRect(-buttonSize / 2, -buttonSize / 2, buttonSize, buttonSize, buttonRadius);
            bg.lineStyle(1, 0x7a3e00, active ? 1 : 0.4);
            bg.strokeRoundedRect(-buttonSize / 2, -buttonSize / 2, buttonSize, buttonSize, buttonRadius);
        };

        const minusBg = this.scene.add.graphics().setPosition(minusX, 0);
        drawButtonBg(minusBg, true);
        const minus = this.scene.add.text(minusX, 0, '-', {
            fontSize: '14px',
            color: '#3e2723',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        const plusBg = this.scene.add.graphics().setPosition(plusX, 0);
        drawButtonBg(plusBg, true);
        const plus = this.scene.add.text(plusX, 0, '+', {
            fontSize: '14px',
            color: '#3e2723',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        const minusZone = this.scene.add.zone(minusX, 0, buttonSize + 6, buttonSize + 6)
            .setInteractive({ useHandCursor: true });
        const plusZone = this.scene.add.zone(plusX, 0, buttonSize + 6, buttonSize + 6)
            .setInteractive({ useHandCursor: true });

        cardContainer.add(minusBg);
        cardContainer.add(plusBg);
        cardContainer.add(minus);
        cardContainer.add(plus);
        cardContainer.add(minusZone);
        cardContainer.add(plusZone);

        const costNext = this.scene.add.text(width / 2 - 92, 8, '', {
            fontSize: '10px',
            color: '#5d4037'
        }).setOrigin(1, 0.5);
        cardContainer.add(costNext);

        plusZone.on('pointerdown', (pointer) => {
            pointer.event.stopPropagation();
            this.upgradeSpell(spellId);
        });

        minusZone.on('pointerdown', (pointer) => {
            pointer.event.stopPropagation();
            this.downgradeSpell(spellId);
        });

        this.scrollContainer.add(cardContainer);
        this.spellCards.push({
            container: cardContainer,
            bg,
            spellId,
            drawCard,
            isUnlocked,
            levelText,
            plus,
            plusBg,
            plusZone,
            minus,
            minusBg,
            minusZone,
            costText,
            costNext,
            icon,
            name,
            lockIcon,
            lockLevelText,
            requiredLevel,
            cardState
        });
        this.updateSpellCard(spellId);
    }

    createSpellDetailSection(x, y, w, h) {
        this.detailContainer = this.scene.add.container(x, y);
        this.container.add(this.detailContainer);
        this.detailContainer.setVisible(false);

        // Background modal
        const paper = this.scene.add.graphics();
        paper.fillStyle(0xfff8e1, 1); // Papel claro
        paper.fillRoundedRect(0, 0, w, h, 4);
        paper.lineStyle(1, 0x8d6e63, 0.5);
        paper.strokeRect(5, 5, w - 10, h - 10);
        this.detailContainer.add(paper);

        const closeBtn = this.scene.add.text(w - 20, 10, '✕', {
            fontSize: '16px',
            color: '#5d4037',
            fontStyle: 'bold'
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        closeBtn.on('pointerdown', () => {
            this.detailContainer.setVisible(false);
        });
        this.detailContainer.add(closeBtn);

        // Placeholder inicial
        this.detailPlaceholder = this.scene.add.text(w / 2, h / 2, 'Selecciona un hechizo\npara ver sus detalles...', {
            fontSize: '14px', color: '#8d6e63', fontStyle: 'italic', align: 'center'
        }).setOrigin(0.5);
        this.detailContainer.add(this.detailPlaceholder);

        // Elementos de detalle (ocultos inicialmente)
        this.detailContent = this.scene.add.container(0, 0);
        this.detailContent.setVisible(false);
        this.detailContainer.add(this.detailContent);

        const paddingX = 22;
        const headerTop = 24;
        const rightX = w - paddingX;
        const iconCenterX = paddingX + 30;
        const iconCenterY = headerTop + 24;

        // Icono gigante
        this.dIcon = this.scene.add.text(iconCenterX, iconCenterY, '', { fontSize: '50px' }).setOrigin(0.5);
        this.detailContent.add(this.dIcon);

        // Nombre
        this.dName = this.scene.add.text(paddingX + 70, headerTop + 10, '', {
            fontSize: '20px', color: '#bf360c', fontStyle: 'bold', fontFamily: Theme.fonts.title
        }).setOrigin(0, 0.5);
        this.detailContent.add(this.dName);

        this.dReqLevel = this.scene.add.text(paddingX + 70, headerTop + 33, '', {
            fontSize: '12px', color: '#6d4c41'
        }).setOrigin(0, 0.5);
        this.detailContent.add(this.dReqLevel);

        // Coste PA
        this.dCost = this.scene.add.text(rightX, headerTop + 10, '', {
            fontSize: '13px', color: '#1565c0', fontStyle: 'bold'
        }).setOrigin(1, 0.5);
        this.detailContent.add(this.dCost);

        this.dRange = this.scene.add.text(rightX, headerTop + 33, '', {
            fontSize: '12px', color: '#6d4c41'
        }).setOrigin(1, 0.5);
        this.detailContent.add(this.dRange);

        const levelsStep = 18;
        const levelsCount = 6;
        const levelStartX = rightX - (levelsCount - 1) * levelsStep;
        const labelRightX = levelStartX - 10;

        this.detailLevelLabel = this.scene.add.text(labelRightX, headerTop - 4, 'Niveles del hechizo:', {
            fontSize: '11px', color: '#6d4c41'
        }).setOrigin(1, 0.5);
        this.detailContent.add(this.detailLevelLabel);

        for (let i = 1; i <= levelsCount; i++) {
            const btn = this.scene.add.text(levelStartX + (i - 1) * levelsStep, headerTop - 4, `${i}`, {
                fontSize: '12px',
                color: '#5d4037',
                fontStyle: 'bold'
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerdown', () => {
                this.selectedDetailLevel = i;
                if (this.selectedSpellId) {
                    this.updateDetailView(this.selectedSpellId);
                }
            });
            this.detailContent.add(btn);
            this.detailLevelButtons.push(btn);
        }

        // Descripción Lore y Efectos
        this.dLore = this.scene.add.text(paddingX, 98, '', {
            fontSize: '13px', color: '#5d4037', fontStyle: 'italic',
            wordWrap: { width: w - paddingX * 2 }, align: 'left'
        }).setOrigin(0, 0);
        this.detailContent.add(this.dLore);

        this.dLevels = this.scene.add.text(paddingX, 170, '', {
            fontSize: '12px', color: '#333',
            fontFamily: 'Consolas, monospace',
            lineSpacing: 6
        });
        this.detailContent.add(this.dLevels);

        const effectsTitleY = 182;
        this.dEffectsTitle = this.scene.add.text(paddingX, effectsTitleY, 'Efectos', {
            fontSize: '14px', color: '#5d4037', fontStyle: 'bold'
        });
        this.detailContent.add(this.dEffectsTitle);

        const tabsY = effectsTitleY + 2;
        this.detailEffectsNormalTab = this.scene.add.text(paddingX + 86, tabsY, 'Normales', {
            fontSize: '12px', color: '#5d4037', fontStyle: 'bold'
        }).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });
        this.detailEffectsCritTab = this.scene.add.text(paddingX + 170, tabsY, 'Criticos', {
            fontSize: '12px', color: '#9e9e9e'
        }).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });

        this.detailEffectsNormalTab.on('pointerdown', () => {
            this.showCritPreview = false;
            if (this.selectedSpellId) {
                this.updateDetailView(this.selectedSpellId);
            }
        });
        this.detailEffectsCritTab.on('pointerdown', () => {
            this.showCritPreview = true;
            if (this.selectedSpellId) {
                this.updateDetailView(this.selectedSpellId);
            }
        });
        this.detailContent.add(this.detailEffectsNormalTab);
        this.detailContent.add(this.detailEffectsCritTab);

        this.dEffects = this.scene.add.text(paddingX, effectsTitleY + 28, '', {
            fontSize: '13px', color: '#333',
            wordWrap: { width: w - paddingX * 2 },
            lineSpacing: 6
        });
        this.detailContent.add(this.dEffects);

        this.dOtherTitle = this.scene.add.text(paddingX, 388, 'Otras caracteristicas', {
            fontSize: '12px', color: '#5d4037', fontStyle: 'bold'
        });
        this.detailContent.add(this.dOtherTitle);

        this.dOther = this.scene.add.text(paddingX, 410, '', {
            fontSize: '12px', color: '#333',
            wordWrap: { width: w - paddingX * 2 },
            lineSpacing: 6
        });
        this.detailContent.add(this.dOther);
    }

    createQuickBar(centerX, y) {
        const title = this.scene.add.text(0, y - 35, 'BARRA RÁPIDA (1-10)', {
            fontSize: '12px', color: '#5d4037', fontWeight: 'bold'
        }).setOrigin(0.5);
        this.container.add(title);

        // Configuración de Slots: 10 slots
        const slotSize = 50;
        this.quickBarSlotSize = slotSize;
        const spacing = 4; // Separación para que se vean bien
        const totalW = 10 * slotSize + 9 * spacing;
        const startX = -totalW / 2 + slotSize / 2;

        for (let i = 0; i < 10; i++) {
            const x = startX + i * (slotSize + spacing);
            this.createQuickSlot(i, x, y, slotSize);
        }
    }

    createQuickSlot(index, x, y, size) {
        const slotContainer = this.scene.add.container(x, y);
        this.container.add(slotContainer);

        const bg = this.scene.add.graphics();
        const draw = (hover) => {
            bg.clear();
            bg.fillStyle(hover ? 0xe0c0a0 : 0xd7ccc8, 1);
            bg.fillRoundedRect(-size / 2, -size / 2, size, size, 4);
            bg.lineStyle(1, this.borderColor, 0.8);
            bg.strokeRoundedRect(-size / 2, -size / 2, size, size, 4);

            if (hover) {
                bg.lineStyle(2, 0xe65100, 1);
                bg.strokeRoundedRect(-size / 2, -size / 2, size, size, 4);
            }
        };
        draw(false);
        slotContainer.add(bg);

        // Numero tecla (USAR .add() NO setParentContainer)
        const numText = this.scene.add.text(-size / 2 + 3, -size / 2 + 3, String(index + 1), {
            fontSize: '10px', color: '#3e2723', fontStyle: 'bold'
        });
        slotContainer.add(numText);

        // Icono
        const icon = this.scene.add.text(0, 0, '', { fontSize: '24px' }).setOrigin(0.5);
        slotContainer.add(icon);

        // Zona interactiva
        const zone = this.scene.add.zone(0, 0, size, size).setInteractive({ useHandCursor: true, draggable: true });

        zone.on('pointerup', () => {
            if (this.isDraggingQuickBar) return;
            this.assignSpellToSlot(index);
        });
        zone.on('pointerover', () => draw(true));
        zone.on('pointerout', () => draw(false));

        zone.on('dragstart', (pointer) => {
            const spellId = this.equippedSpells[index];
            if (!spellId) return;
            const spell = this.classSpells.find(s => s.id === spellId);
            if (!spell) return;

            this.isDraggingQuickBar = true;
            this.dragSlotIndex = index;
            this.dragIcon = this.scene.add.text(pointer.x, pointer.y, spell.icon, {
                fontSize: '26px'
            }).setOrigin(0.5).setDepth(4000).setScrollFactor(0);
            icon.setAlpha(0.2);
        });

        zone.on('drag', (pointer) => {
            if (this.dragIcon) {
                this.dragIcon.setPosition(pointer.x, pointer.y);
            }
        });

        zone.on('dragend', (pointer) => {
            if (this.dragSlotIndex === -1) return;

            const dropIndex = this.getSlotIndexAt(pointer);
            if (dropIndex !== null && dropIndex !== this.dragSlotIndex) {
                this.swapQuickSlots(this.dragSlotIndex, dropIndex);
            }

            this.dragSlotIndex = -1;
            this.isDraggingQuickBar = false;
            if (this.dragIcon) {
                this.dragIcon.destroy();
                this.dragIcon = null;
            }
            icon.setAlpha(1);
        });

        slotContainer.add(zone);

        // Actualizar visual inicial
        const spellId = this.equippedSpells[index];
        if (spellId) {
            const spell = this.classSpells.find(s => s.id === spellId);
            if (spell) icon.setText(spell.icon);
        }

        this.slotElements.push({ container: slotContainer, icon, index, zone });
    }

    getSlotIndexAt(pointer): number | null {
        if (!this.container) return null;
        const local = this.container.getLocalPoint(pointer.x, pointer.y);
        const half = this.quickBarSlotSize / 2;

        for (const slot of this.slotElements) {
            const dx = Math.abs(local.x - slot.container.x);
            const dy = Math.abs(local.y - slot.container.y);
            if (dx <= half && dy <= half) {
                return slot.index;
            }
        }

        return null;
    }

    swapQuickSlots(fromIndex: number, toIndex: number) {
        const fromId = this.equippedSpells[fromIndex] || null;
        const toId = this.equippedSpells[toIndex] || null;

        this.equippedSpells[fromIndex] = toId;
        this.equippedSpells[toIndex] = fromId;

        this.updateQuickBarIcons();
        this.player.spellIds = this.equippedSpells.filter(id => !!id);
        this.scene.events.emit('spells-changed', this.getEquippedSpells());
    }

    updateQuickBarIcons() {
        for (const slot of this.slotElements) {
            const spellId = this.equippedSpells[slot.index];
            if (!spellId) {
                slot.icon.setText('');
                continue;
            }
            const spell = this.classSpells.find(s => s.id === spellId);
            slot.icon.setText(spell ? spell.icon : '');
        }
    }

    selectSpell(spellId, isUnlocked: boolean = true) {
        this.selectedSpellId = spellId;
        this.selectedSpellUnlocked = isUnlocked;
        const spell = this.classSpells.find(s => s.id === spellId);

        if (!spell) return;

        const currentLevel = this.getSpellLevel(spellId);
        this.selectedDetailLevel = Math.max(1, Math.min(6, currentLevel));

        // Update cards visual
        this.spellCards.forEach(c => {
            if (c.isUnlocked) c.drawCard(c.spellId === spellId);
        });

        this.detailPlaceholder.setVisible(false);
        this.detailContent.setVisible(true);
        this.detailContainer.setVisible(true);

        this.updateDetailView(spellId);
    }

    updateDetailView(spellId: string) {
        const spell = this.classSpells.find(s => s.id === spellId);
        if (!spell) return;

        const currentLevel = this.getSpellLevel(spellId);
        const detailLevel = Math.max(1, Math.min(6, this.selectedDetailLevel));

        this.dIcon.setText(spell.icon);
        this.dName.setText(spell.name);

        const requiredLevel = this.spellUnlockLevels[spellId] || 1;
        this.dReqLevel.setText(`Nivel requerido: ${requiredLevel}`);
        this.dCost.setText(`${spell.paCost} PA`);
        this.dRange.setText(`${spell.minRange}-${spell.maxRange} PAL`);
        this.dLore.setText(spell.description);

        this.updateLevelButtons(currentLevel, detailLevel);
        if (this.detailEffectsNormalTab && this.detailEffectsCritTab) {
            this.detailEffectsNormalTab.setColor(this.showCritPreview ? '#9e9e9e' : '#5d4037');
            this.detailEffectsCritTab.setColor(this.showCritPreview ? '#bf360c' : '#9e9e9e');
        }

        const elementIcon = this.getElementIcon(spell.element);
        const elementName = this.getElementName(spell.element);
        const damageRange = this.getDamageRangeForLevel(spell, detailLevel, this.showCritPreview);
        const healRange = this.getHealRangeForLevel(spell, detailLevel, this.showCritPreview);

        const levelLines: string[] = [];
        if (damageRange) {
            const { min, max } = damageRange;
            levelLines.push(`${elementIcon} Daño ${elementName}: ${min}-${max}`);
        }
        if (healRange) {
            const { min, max } = healRange;
            levelLines.push(`${elementIcon} Curacion: ${min}-${max}`);
        }
        if (levelLines.length === 0) {
            levelLines.push(`${elementIcon} Efecto especial`);
        }

        const areaName = spell.areaPattern === 'single' ? 'Monobjetivo' :
            spell.areaPattern === 'circle' ? `Circular (${spell.areaSize})` :
                spell.areaPattern === 'cross' ? `Cruz (${spell.areaSize})` :
                    spell.areaPattern === 'line' ? `Linea (${spell.areaSize})` : 'Zona';

        const extraEffects: string[] = [];
        if (spell.effects && spell.effects.length > 0) {
            extraEffects.push(...spell.effects.map(eff => {
                const typeName = eff.type === 'buff' ? 'Mejora' :
                    eff.type === 'debuff' ? 'Maldicion' :
                        eff.type === 'push' ? 'Empuje' :
                            eff.type === 'summon' ? 'Invocacion' : eff.type;
                return `• ${typeName}`;
            }));
        }

        const effectsText = [...levelLines.map(line => `• ${line}`), ...extraEffects];
        this.dEffects.setText(effectsText.length > 0 ? effectsText.join('\n') : 'Sin efectos adicionales.');

        const otherText = [
            `Linea de vision: ${spell.requiresLineOfSight ? 'Si' : 'No'}`,
            `Area: ${areaName}`,
            `Nivel actual: ${currentLevel}/6`,
            `Vista: Nivel ${detailLevel}${this.showCritPreview ? ' (Critico)' : ''}`
        ].join('\n');
        this.dOther.setText(otherText);
    }

    updateLevelButtons(currentLevel: number, detailLevel: number) {
        this.detailLevelButtons.forEach((btn, index) => {
            const lvl = index + 1;
            if (lvl === detailLevel) {
                btn.setColor('#bf360c');
            } else if (lvl > currentLevel) {
                btn.setColor('#9e9e9e');
            } else {
                btn.setColor('#5d4037');
            }
        });
    }

    getElementIcon(element: string): string {
        switch (element) {
            case 'fire': return '🔥';
            case 'water': return '💧';
            case 'earth': return '🪨';
            case 'air': return '💨';
            default: return '⚪';
        }
    }

    getElementName(element: string): string {
        switch (element) {
            case 'fire': return 'Fuego';
            case 'water': return 'Agua';
            case 'earth': return 'Tierra';
            case 'air': return 'Aire';
            default: return 'Neutral';
        }
    }

    getDamageRangeForLevel(spell, level: number, isCrit: boolean): { min: number; max: number } | null {
        if (!spell || spell.baseDamage <= 0) return null;

        const critMultiplier = 1.5;
        let base = spell.getBaseDamageForLevel(level);
        if (isCrit) base = Math.floor(base * critMultiplier);

        const statBonus = this.getElementStatBonus(spell.element);
        const scaled = Math.floor(base * (1 + statBonus / 100));

        const variance = 0.1;
        const min = Math.floor(scaled * (1 - variance));
        const max = Math.floor(scaled * (1 + variance));
        return { min, max };
    }

    getHealRangeForLevel(spell, level: number, isCrit: boolean): { min: number; max: number } | null {
        if (!spell || spell.baseHeal <= 0) return null;

        const critMultiplier = 1.5;
        let base = spell.getBaseHealForLevel(level);
        if (isCrit) base = Math.floor(base * critMultiplier);

        const wisBonus = this.player?.stats?.characteristics?.wis || 0;
        const scaled = Math.floor(base * (1 + wisBonus / 100));
        return { min: scaled, max: scaled };
    }

    getElementStatBonus(element: string): number {
        const chars = this.player?.stats?.characteristics || {};
        switch (element) {
            case 'fire': return chars.int || 0;
            case 'water': return chars.cha || 0;
            case 'earth': return chars.str || 0;
            case 'air': return chars.agi || 0;
            default: return 0;
        }
    }

    assignSpellToSlot(slotIndex) {
        if (!this.selectedSpellId) return;
        if (!this.selectedSpellUnlocked) return;

        const spell = this.classSpells.find(s => s.id === this.selectedSpellId);
        if (!spell) return;

        const existingIndex = this.equippedSpells.findIndex(id => id === this.selectedSpellId);
        if (existingIndex > -1) {
            this.equippedSpells[existingIndex] = null;
        }

        this.equippedSpells[slotIndex] = this.selectedSpellId;

        // Update Slot UI
        this.updateQuickBarIcons();

        console.log(`[SpellBook] Asignado ${spell.name} a slot ${slotIndex + 1}`);
        this.scene.events.emit('spells-changed', this.getEquippedSpells());
    }

    updateSpellPointsText() {
        if (!this.spellPointsText) return;
        const points = this.player?.spellPoints || 0;
        this.spellPointsText.setText(`${points}`);
    }

    refreshSpellCards() {
        for (const card of this.spellCards) {
            this.updateSpellCard(card.spellId);
        }
    }

    getSpellLevel(spellId: string): number {
        if (!this.isSpellUnlocked(spellId)) return 0;
        const level = this.player?.spellLevels?.[spellId] || 1;
        return Math.max(1, level);
    }

    isSpellUnlocked(spellId: string): boolean {
        const playerLevel = this.player?.stats?.level || 1;
        const required = this.spellUnlockLevels[spellId] || 1;
        return playerLevel >= required;
    }

    canUpgradeSpell(spellId: string): boolean {
        if (!this.isSpellUnlocked(spellId)) return false;
        const currentLevel = this.getSpellLevel(spellId);
        if (currentLevel >= 6) return false;
        const cost = Math.max(1, currentLevel);
        return (this.player?.spellPoints || 0) >= cost;
    }

    canDowngradeSpell(spellId: string): boolean {
        if (!this.isSpellUnlocked(spellId)) return false;
        const currentLevel = this.getSpellLevel(spellId);
        return currentLevel > 1;
    }

    upgradeSpell(spellId: string) {
        if (!this.canUpgradeSpell(spellId)) return;
        const currentLevel = this.getSpellLevel(spellId);
        const cost = Math.max(1, currentLevel);

        this.player.spellPoints -= cost;
        this.player.spellLevels[spellId] = currentLevel + 1;
        this.updateSpellPointsText();
        this.updateSpellCard(spellId);

        if (this.selectedSpellId === spellId) {
            this.selectSpell(spellId, true);
        }

        this.scene.events.emit('spell-levels-changed', {
            spellPoints: this.player.spellPoints,
            spellLevels: this.player.spellLevels
        });
    }

    downgradeSpell(spellId: string) {
        if (!this.canDowngradeSpell(spellId)) return;
        const currentLevel = this.getSpellLevel(spellId);
        const refund = Math.max(1, currentLevel - 1);

        this.player.spellPoints += refund;
        this.player.spellLevels[spellId] = currentLevel - 1;
        this.updateSpellPointsText();
        this.updateSpellCard(spellId);

        if (this.selectedSpellId === spellId) {
            this.selectSpell(spellId, true);
        }

        this.scene.events.emit('spell-levels-changed', {
            spellPoints: this.player.spellPoints,
            spellLevels: this.player.spellLevels
        });
    }

    updateSpellCard(spellId: string) {
        const card = this.spellCards.find(c => c.spellId === spellId);
        if (!card) return;
        const level = this.getSpellLevel(spellId);
        const isUnlocked = this.isSpellUnlocked(spellId);
        card.isUnlocked = isUnlocked;
        if (card.cardState) card.cardState.isUnlocked = isUnlocked;
        card.levelText.setText(`Nivel ${level}`);
        card.levelText.setAlpha(isUnlocked ? 1 : 0.5);

        if (card.icon) card.icon.setAlpha(isUnlocked ? 1 : 0.45);
        if (card.name) card.name.setAlpha(isUnlocked ? 1 : 0.45);
        if (card.costText) card.costText.setAlpha(isUnlocked ? 1 : 0.45);

        if (card.lockIcon) card.lockIcon.setVisible(!isUnlocked);
        if (card.lockLevelText) card.lockLevelText.setVisible(!isUnlocked);

        if (card.drawCard) card.drawCard(this.selectedSpellId === spellId);

        if (card.plus) {
            const canUpgrade = this.canUpgradeSpell(spellId);
            card.plus.setVisible(canUpgrade);
            if (card.plusBg) card.plusBg.setVisible(canUpgrade);
            if (card.plusZone) card.plusZone.setVisible(canUpgrade);
        }

        if (card.minus) {
            const canDowngrade = this.canDowngradeSpell(spellId);
            card.minus.setVisible(canDowngrade);
            if (card.minusBg) card.minusBg.setVisible(canDowngrade);
            if (card.minusZone) card.minusZone.setVisible(canDowngrade);
        }

        if (card.costNext) {
            const cost = Math.max(1, level);
            card.costNext.setText(`Coste sig.: ${cost}`);
            card.costNext.setAlpha(isUnlocked ? 1 : 0.5);
        }
    }

    getEquippedSpells() {
        return this.equippedSpells.map(id => {
            if (!id) return null;
            return this.classSpells.find(s => s.id === id);
        }).filter(s => s !== null && s !== undefined);
    }

    show() {
        this.container.setVisible(true);
        this.container.setScale(0.9);
        this.scene.tweens.add({ targets: this.container, scale: 1, duration: 250, ease: 'Back.out' });
        this.isVisible = true;
        this.scene.events.emit('panel-opened');
    }

    hide() {
        this.container.setVisible(false);
        this.isVisible = false;
        this.selectedSpellId = null;
        this.scene.events.emit('panel-closed');
    }

    toggle() {
        this.isVisible ? this.hide() : this.show();
    }
}
