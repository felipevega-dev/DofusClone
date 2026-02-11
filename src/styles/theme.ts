/**
 * theme.ts - Sistema de diseño unificado
 * Inspirado en la estética de Dofus (tonos tierra, pergamino, acentos vibrantes)
 */

/** Estilo de texto para Phaser */
export interface TextStyle {
    fontFamily: string;
    fontSize: string;
    fontStyle?: string;
    color: string;
    [key: string]: any;
}

/** Tipo de texto predefinido */
export type TextType = 'body' | 'title' | 'header' | 'small';

export const Theme = {
    colors: {
        // Fondos
        background: '#1a1a1d',      // Fondo general oscuro
        panelBg: '#c8be9c',         // Color pergamino/papel (Updated to match Inventory/Stats)
        panelBgLight: '#f4e7c3',    // Color pergamino más claro
        panelBgDark: '#2b2b2b',     // Fondo oscuro para paneles alternativos
        panelOverlay: 'rgba(0, 0, 0, 0.7)', // Overlay oscuro

        // Bordes y Marcos
        border: '#5d4037',          // Marrón oscuro madera
        borderLight: '#8d6e63',     // Marrón claro
        borderGold: '#ffd700',      // Dorado para bordes especiales
        borderHighlight: '#ffffff', // Borde blanco/resaltado

        // Textos
        textPrimary: '#3e2723',     // Marrón muy oscuro para texto en pergamino
        textSecondary: '#5d4037',   // Marrón medio
        textLight: '#f5f5f5',       // Texto claro para fondos oscuros
        textHighlight: '#ff6f00',   // Naranja vibrante para resaltar
        textGold: '#ffd700',        // Dorado

        // UI Interactiva
        buttonPrimary: '#ff9800',   // Naranja principal
        buttonPrimaryHover: '#fb8c00',
        buttonSecondary: '#8bc34a', // Verde confirmación
        buttonSecondaryHover: '#7cb342', // Verde hover
        buttonDanger: '#e53935',    // Rojo peligro/cancelar

        // Items y Rarezas
        common: '#bdbdbd',
        magic: '#42a5f5',
        rare: '#ffca28',
        legendary: '#ab47bc',

        // Barras de Estado
        hp: '#e53935', // Rojo vida
        mp: '#1e88e5', // Azul maná/PM
        pa: '#1976d2', // Azul PA
        xp: '#7cb342', // Verde experiencia
        energy: '#ffeb3b', // Amarillo energía

        // Utilidades
        overlay: 'rgba(0, 0, 0, 0.6)'
    },

    fonts: {
        main: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
        title: "'Cinzel', 'Trajan Pro', serif",
        size: {
            xs: '10px',
            s: '12px',
            m: '14px',
            l: '18px',
            xl: '24px',
            xxl: '32px'
        } as Record<string, string>
    },

    ui: {
        borderRadius: 12,
        borderWidth: 4,
        padding: 15,
        shadow: '0 4px 6px rgba(0,0,0,0.3)'
    },

    // Métodos helper para Phaser
    hex: (colorString: string | number): number => {
        if (!colorString) return 0xffffff;
        if (typeof colorString === 'number') return colorString;
        return parseInt(colorString.replace('#', '0x'), 16);
    },

    // Helper para obtener estilo de texto común rapidamente
    getTextStyle: (type: TextType = 'body', override: Partial<TextStyle> = {}): TextStyle => {
        let base: TextStyle = {
            fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
            fontSize: '14px',
            color: '#3e2723'
        };

        if (type === 'title') {
            base = {
                fontFamily: "'Cinzel', 'Trajan Pro', serif",
                fontSize: '20px',
                fontStyle: 'bold',
                color: '#ffffff'
            };
        } else if (type === 'header') {
            base = {
                fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
                fontSize: '16px',
                fontStyle: 'bold',
                color: '#5d4037'
            };
        } else if (type === 'small') {
            base = {
                fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
                fontSize: '12px',
                color: '#5d4037'
            };
        }

        return { ...base, ...override };
    }
};

// Exportar helper global para depuración
(window as any).GameTheme = Theme;

/**
 * Sincroniza los colores de Theme con CSS custom properties.
 * Llamar una vez al inicio para garantizar que DOM y Phaser usen los mismos valores.
 */
export function syncThemeToCSSVars(): void {
    const root = document.documentElement;
    root.style.setProperty('--bg-color', Theme.colors.background);
    root.style.setProperty('--panel-bg', Theme.colors.panelBg);
    root.style.setProperty('--panel-bg-light', Theme.colors.panelBgLight);
    root.style.setProperty('--border-color', Theme.colors.border);
    root.style.setProperty('--border-gold', Theme.colors.borderGold);
    root.style.setProperty('--accent-color', Theme.colors.textHighlight);
    root.style.setProperty('--text-color', Theme.colors.textPrimary);
    root.style.setProperty('--success-color', Theme.colors.xp);
    root.style.setProperty('--error-color', Theme.colors.buttonDanger);
    root.style.setProperty('--gold', Theme.colors.borderGold);
}
