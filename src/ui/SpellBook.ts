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

    constructor(scene) {
        this.scene = scene;
        this.isVisible = false;
        this.player = null;
        this.container = null;

        // Ahora 10 slots para hechizos en barra rápida
        this.equippedSpells = new Array(10).fill(null);
        this.selectedSpellId = null;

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

        const { width, height } = this.scene.scale;

        // Panel más ancho para el estilo "libro abierto"
        const panelWidth = 950;
        const panelHeight = 600;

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

        // Header
        this.createHeader(panelWidth, panelHeight);

        // ===== PÁGINA IZQUIERDA: LISTA DE HECHIZOS (SCROLL) =====
        this.createSpellListSection(-panelWidth / 2 + 30, -panelHeight / 2 + 70, panelWidth / 2 - 60, panelHeight - 200);

        // ===== PÁGINA DERECHA: DETALLE HECHIZO =====
        this.createSpellDetailSection(30, -panelHeight / 2 + 70, panelWidth / 2 - 60, panelHeight - 200);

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
    }

    createHeader(panelWidth, panelHeight) {
        const headerBg = this.scene.add.graphics();
        headerBg.fillStyle(this.borderColor, 1);
        headerBg.fillRoundedRect(-panelWidth / 2 + 10, -panelHeight / 2 + 10, panelWidth - 20, 40, { tl: 10, tr: 10, bl: 0, br: 0 });
        this.container.add(headerBg);

        const classIcons = { 'Warrior': '⚔️', 'Mage': '🔮', 'Archer': '🏹' };
        const icon = classIcons[this.player.race] || '📖';

        const title = this.scene.add.text(0, -panelHeight / 2 + 30, `${icon} GRIMORIO - ${this.player.race.toUpperCase()}`, {
            fontSize: '20px',
            fontFamily: Theme.fonts.title,
            fontStyle: 'bold',
            color: '#fff'
        }).setOrigin(0.5);
        this.container.add(title);
    }

    createSpellListSection(x, y, w, h) {
        // Título de sección
        const title = this.scene.add.text(x + w / 2, y - 20, 'HECHIZOS DE CLASE', {
            fontSize: '14px', color: '#5d4037', fontWeight: 'bold'
        }).setOrigin(0.5);
        this.container.add(title);

        // 1. ZONA DE SCROLL (Drag) - PRIMERO para que esté al fondo y capture drags vacíos
        const scrollZone = this.scene.add.zone(x + w / 2, y + h / 2, w, h)
            .setInteractive({ useHandCursor: true, draggable: true });
        this.container.add(scrollZone);

        // Fondo del área de scroll
        const bg = this.scene.add.graphics();
        bg.fillStyle(0x000000, 0.05);
        bg.fillRoundedRect(x, y, w, h, 8);
        this.container.add(bg);

        // MÁSCARA
        this.maskShape = this.scene.make.graphics();
        this.maskShape.fillStyle(0xffffff);
        const globalX = (this.scene.scale.width / 2) + x;
        const globalY = (this.scene.scale.height / 2) + y;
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

        // Grid Config
        const cols = 3;
        const spacing = 10;
        const cardWidth = 80;
        const cardHeight = 100;
        const gridW = cols * cardWidth + (cols - 1) * spacing;
        const startX = x + (w - gridW) / 2 + cardWidth / 2;
        const startY = y + cardHeight / 2 + 10;

        // Generar cartas
        this.classSpells.forEach((spell, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);

            const cx = startX + col * (cardWidth + spacing);
            const cy = startY + row * (cardHeight + spacing);

            // Determinar nivel requerido
            let requiredLevel = 1;
            for (const [lvl, indices] of Object.entries(SpellUnlockLevels)) {
                if (indices.includes(i)) {
                    requiredLevel = parseInt(lvl);
                    break;
                }
            }

            this.createSpellCard(spell, spell.id, cx, cy, cardWidth, cardHeight, requiredLevel);
        });

        // Calcular limites de scroll
        const totalRows = Math.ceil(this.classSpells.length / cols);
        const contentHeight = totalRows * (cardHeight + spacing) + 20;

        if (contentHeight > h) {
            this.minScrollY = -(contentHeight - h);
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

        const bg = this.scene.add.graphics();

        const drawCard = (selected) => {
            bg.clear();
            // Fondo
            bg.fillStyle(selected ? 0xfbe9e7 : (isUnlocked ? 0xd7ccc8 : 0x5d4037), isUnlocked ? 1 : 0.8);
            bg.fillRoundedRect(-width / 2, -height / 2, width, height, 6);
            // Borde
            bg.lineStyle(selected ? 2 : 1, selected ? 0xe65100 : this.borderColor, 1);
            bg.strokeRoundedRect(-width / 2, -height / 2, width, height, 6);
        };
        drawCard(false);
        cardContainer.add(bg);

        if (!isUnlocked) {
            const lock = this.scene.add.text(0, -10, '🔒', { fontSize: '24px' }).setOrigin(0.5);
            cardContainer.add(lock);
            const lvl = this.scene.add.text(0, 20, `Nvl ${requiredLevel}`, { fontSize: '12px', color: '#fff' }).setOrigin(0.5);
            cardContainer.add(lvl);
        } else {
            const icon = this.scene.add.text(0, -15, spell.icon, { fontSize: '32px' }).setOrigin(0.5);
            cardContainer.add(icon);

            const name = this.scene.add.text(0, 25, spell.name, {
                fontSize: '10px', color: '#3e2723', fontStyle: 'bold',
                wordWrap: { width: width - 5 }, align: 'center'
            }).setOrigin(0.5);
            cardContainer.add(name);

            // Zona interactiva que captura el click pero propaga para el scroll si es drag (aunque 'draggable' en zone de abajo maneja el fondo)
            // Para click en carta, usamos una zona encima.
            const zone = this.scene.add.zone(0, 0, width, height).setInteractive({ useHandCursor: true });

            zone.on('pointerdown', (pointer) => {
                pointer.event.stopPropagation(); // Evitar que el click pase al fondo (zona de scroll)
                this.selectSpell(spellId);
            });
            zone.on('pointerover', () => { if (this.selectedSpellId !== spellId) bg.setAlpha(0.7); });
            zone.on('pointerout', () => { bg.setAlpha(1); });

            cardContainer.add(zone);
        }

        this.scrollContainer.add(cardContainer);
        this.spellCards.push({ container: cardContainer, bg, spellId, drawCard, isUnlocked });
    }

    createSpellDetailSection(x, y, w, h) {
        this.detailContainer = this.scene.add.container(x, y);
        this.container.add(this.detailContainer);

        // Background papel
        const paper = this.scene.add.graphics();
        paper.fillStyle(0xfff8e1, 1); // Papel claro
        paper.fillRoundedRect(0, 0, w, h, 4);
        paper.lineStyle(1, 0x8d6e63, 0.5);
        paper.strokeRect(5, 5, w - 10, h - 10);
        this.detailContainer.add(paper);

        // Placeholder inicial
        this.detailPlaceholder = this.scene.add.text(w / 2, h / 2, 'Selecciona un hechizo\npara ver sus detalles...', {
            fontSize: '14px', color: '#8d6e63', fontStyle: 'italic', align: 'center'
        }).setOrigin(0.5);
        this.detailContainer.add(this.detailPlaceholder);

        // Elementos de detalle (ocultos inicialmente)
        this.detailContent = this.scene.add.container(0, 0);
        this.detailContent.setVisible(false);
        this.detailContainer.add(this.detailContent);

        // Icono gigante
        this.dIcon = this.scene.add.text(60, 60, '', { fontSize: '60px' }).setOrigin(0.5);
        this.detailContent.add(this.dIcon);

        // Nombre
        this.dName = this.scene.add.text(120, 40, '', {
            fontSize: '22px', color: '#bf360c', fontStyle: 'bold', fontFamily: Theme.fonts.title
        }).setOrigin(0, 0.5);
        this.detailContent.add(this.dName);

        // Coste PA
        this.dCost = this.scene.add.text(120, 70, '', {
            fontSize: '14px', color: '#1565c0', fontStyle: 'bold'
        }).setOrigin(0, 0.5);
        this.detailContent.add(this.dCost);

        // Descripción Lore y Efectos
        this.dLore = this.scene.add.text(w / 2, 140, '', {
            fontSize: '13px', color: '#5d4037', fontStyle: 'italic',
            wordWrap: { width: w - 30 }, align: 'center'
        }).setOrigin(0.5, 0);
        this.detailContent.add(this.dLore);

        // Stats Técnicos
        this.dStats = this.scene.add.text(20, 240, '', {
            fontSize: '14px', color: '#333',
            fontFamily: 'Consolas, monospace',
            lineSpacing: 10
        });
        this.detailContent.add(this.dStats);
    }

    createQuickBar(centerX, y) {
        const title = this.scene.add.text(0, y - 35, 'BARRA RÁPIDA (1-10)', {
            fontSize: '12px', color: '#5d4037', fontWeight: 'bold'
        }).setOrigin(0.5);
        this.container.add(title);

        // Configuración de Slots: 10 slots
        const slotSize = 50;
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
        const zone = this.scene.add.zone(0, 0, size, size).setInteractive({ useHandCursor: true });

        zone.on('pointerdown', () => this.assignSpellToSlot(index));
        zone.on('pointerover', () => draw(true));
        zone.on('pointerout', () => draw(false));

        slotContainer.add(zone);

        // Actualizar visual inicial
        const spellId = this.equippedSpells[index];
        if (spellId) {
            const spell = this.classSpells.find(s => s.id === spellId);
            if (spell) icon.setText(spell.icon);
        }

        this.slotElements.push({ container: slotContainer, icon, index });
    }

    selectSpell(spellId) {
        this.selectedSpellId = spellId;
        const spell = this.classSpells.find(s => s.id === spellId);

        if (!spell) return;

        // Update cards visual
        this.spellCards.forEach(c => {
            if (c.isUnlocked) c.drawCard(c.spellId === spellId);
        });

        // Show details
        this.detailPlaceholder.setVisible(false);
        this.detailContent.setVisible(true);

        this.dIcon.setText(spell.icon);
        this.dName.setText(spell.name);
        this.dCost.setText(`${spell.paCost} PA`);

        // Descripción ÚNICA
        this.dLore.setText(spell.description);

        let statsText = `Alcance: ${spell.minRange} - ${spell.maxRange}\n`;
        statsText += `Línea de visión: ${spell.requiresLineOfSight ? 'Sí' : 'No'}\n`;

        if (spell.baseDamage > 0) statsText += `Daño: ${spell.baseDamage} (${spell.element})\n`;
        if (spell.baseHeal > 0) statsText += `Cura: ${spell.baseHeal}\n`;

        const areaName = spell.areaPattern === 'single' ? 'Monobjetivo' :
            spell.areaPattern === 'circle' ? `Circular (${spell.areaSize})` :
                spell.areaPattern === 'cross' ? `Cruz (${spell.areaSize})` :
                    spell.areaPattern === 'line' ? `Línea (${spell.areaSize})` : 'Zona';

        statsText += `Área: ${areaName}`;

        // Añadir info de efectos si existen
        if (spell.effects && spell.effects.length > 0) {
            statsText += `\n\nEfectos:\n`;
            spell.effects.forEach(eff => {
                const typeName = eff.type === 'buff' ? 'Mejora' :
                    eff.type === 'debuff' ? 'Maldición' :
                        eff.type === 'push' ? 'Empuje' :
                            eff.type === 'summon' ? 'Invocación' : eff.type;
                statsText += `- ${typeName}\n`;
            });
        }

        this.dStats.setText(statsText);
    }

    assignSpellToSlot(slotIndex) {
        if (!this.selectedSpellId) return;

        const spell = this.classSpells.find(s => s.id === this.selectedSpellId);
        if (!spell) return;

        this.equippedSpells[slotIndex] = this.selectedSpellId;

        // Update Slot UI
        this.slotElements[slotIndex].icon.setText(spell.icon);

        console.log(`[SpellBook] Asignado ${spell.name} a slot ${slotIndex + 1}`);
        this.scene.events.emit('spells-changed', this.getEquippedSpells());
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
