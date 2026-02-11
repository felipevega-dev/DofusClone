/**
 * SpellConstants.ts - Constantes para el sistema de hechizos
 * Archivo separado para evitar dependencias circulares
 */

import type { SpellElement, AreaPattern } from '../types/index.js';

// Tipos de elementos (para cálculo de daño y resistencias)
export const Elements: Record<string, SpellElement> = {
    NEUTRAL: 'neutral',
    FIRE: 'fire',      // Inteligencia
    WATER: 'water',    // Chance
    EARTH: 'earth',    // Fuerza
    AIR: 'air'         // Agilidad
};

// Patrones de área de efecto
export const AreaPatterns: Record<string, AreaPattern> = {
    SINGLE: 'single',       // Solo 1 celda
    CROSS: 'cross',         // Cruz (+)
    CIRCLE: 'circle',       // Círculo
    LINE: 'line'            // Línea recta
};
