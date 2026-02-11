/**
 * BuffSystem.ts - Sistema de buffs y debuffs temporales
 * Maneja efectos que duran varios turnos
 */

import { EventBus, GameEvents } from '../core/EventBus.js';

export interface ActiveEffectConfig {
    id?: string;
    name?: string;
    type?: EffectTypeName;
    stat?: string | null;
    amount?: number;
    duration?: number;
    source?: unknown;
    color?: number;
    icon?: string;
    tickDamage?: number;
    tickHeal?: number;
    shieldAmount?: number;
}

/**
 * Tipos de efectos
 */
export const EffectType = {
    BUFF: 'buff',
    DEBUFF: 'debuff',
    DOT: 'dot',           // Danio por turno
    HOT: 'hot',           // Curacion por turno
    SHIELD: 'shield',
    STUN: 'stun',
    ROOT: 'root'          // No puede moverse
} as const;

export type EffectTypeName = typeof EffectType[keyof typeof EffectType];

/**
 * Representa un efecto activo
 */
export class ActiveEffect {
    id: string;
    name: string;
    type: EffectTypeName;
    stat: string | null;
    amount: number;
    duration: number;
    source: unknown;
    color: number;
    icon: string;
    tickDamage: number;
    tickHeal: number;
    shieldAmount: number;

    constructor(config: ActiveEffectConfig) {
        this.id = config.id || `effect_${Date.now()}`;
        this.name = config.name || 'Efecto';
        this.type = config.type || EffectType.BUFF;
        this.stat = config.stat || null;       // Stat afectada (str, int, etc.)
        this.amount = config.amount || 0;      // Valor del efecto
        this.duration = config.duration || 1;  // Turnos restantes
        this.source = config.source || null;   // Quien aplico el efecto
        this.color = config.color || 0xffffff;
        this.icon = config.icon || '✨';

        // Para DOT/HOT
        this.tickDamage = config.tickDamage || 0;
        this.tickHeal = config.tickHeal || 0;

        // Para shield
        this.shieldAmount = config.shieldAmount || 0;
    }

    /**
     * Reduce la duracion en 1 turno
     * @returns True si el efecto expiro
     */
    tick(): boolean {
        this.duration--;
        return this.duration <= 0;
    }
}

/**
 * Gestiona los buffs y debuffs de una entidad
 */
export class BuffManager {
    private entity: any;
    private effects: ActiveEffect[];

    constructor(entity: any) {
        this.entity = entity;
        this.effects = [];
    }

    /**
     * Anade un efecto a la entidad
     */
    addEffect(effectConfig: ActiveEffectConfig): void {
        const effect = new ActiveEffect(effectConfig);

        // Verificar si ya existe uno del mismo tipo (para stackear o reemplazar)
        const existing = this.effects.find(e => e.id === effect.id);

        if (existing) {
            // Refrescar duracion si ya existe
            existing.duration = Math.max(existing.duration, effect.duration);
            console.log(`[BuffManager] Refrescado: ${effect.name}`);
        } else {
            this.effects.push(effect);

            // Aplicar efecto inmediato si es buff/debuff de stat
            if (effect.type === EffectType.BUFF || effect.type === EffectType.DEBUFF) {
                this.applyStatModifier(effect);
            }

            console.log(`[BuffManager] Aplicado: ${effect.name} (${effect.duration} turnos)`);
        }

        EventBus.emit(GameEvents.EFFECT_APPLIED, { entity: this.entity, effect });
    }

    /**
     * Remueve un efecto especifico
     */
    removeEffect(effectId: string): void {
        const idx = this.effects.findIndex(e => e.id === effectId);
        if (idx === -1) return;

        const effect = this.effects[idx];

        // Remover modificador de stat
        if (effect.type === EffectType.BUFF || effect.type === EffectType.DEBUFF) {
            this.removeStatModifier(effect);
        }

        this.effects.splice(idx, 1);
        console.log(`[BuffManager] Removido: ${effect.name}`);

        EventBus.emit(GameEvents.EFFECT_REMOVED, { entity: this.entity, effect });
    }

    /**
     * Procesa efectos al inicio del turno de la entidad
     */
    processTurnStart(): void {
        const expiredEffects: ActiveEffect[] = [];

        for (const effect of this.effects) {
            // Aplicar DOT
            if (effect.type === EffectType.DOT && effect.tickDamage > 0) {
                this.entity.takeDamage(effect.tickDamage, 'poison');
                console.log(`[BuffManager] DOT: -${effect.tickDamage} HP`);
            }

            // Aplicar HOT
            if (effect.type === EffectType.HOT && effect.tickHeal > 0) {
                this.entity.heal(effect.tickHeal);
                console.log(`[BuffManager] HOT: +${effect.tickHeal} HP`);
            }

            // Reducir duracion
            const expired = effect.tick();
            if (expired) {
                expiredEffects.push(effect);
            }
        }

        // Remover efectos expirados
        for (const effect of expiredEffects) {
            this.removeEffect(effect.id);
        }
    }

    /**
     * Aplica modificador de stat
     */
    applyStatModifier(effect: ActiveEffect): void {
        if (!effect.stat || !effect.amount) return;

        const modifier = effect.type === EffectType.DEBUFF ? -effect.amount : effect.amount;

        if (this.entity.stats?.characteristics?.[effect.stat] !== undefined) {
            this.entity.stats.characteristics[effect.stat] += modifier;
        }
    }

    /**
     * Remueve modificador de stat
     */
    removeStatModifier(effect: ActiveEffect): void {
        if (!effect.stat || !effect.amount) return;

        const modifier = effect.type === EffectType.DEBUFF ? -effect.amount : effect.amount;

        if (this.entity.stats?.characteristics?.[effect.stat] !== undefined) {
            this.entity.stats.characteristics[effect.stat] -= modifier;
        }
    }

    /**
     * Verifica si tiene un efecto de tipo especifico
     */
    hasEffectType(type: EffectTypeName): boolean {
        return this.effects.some(e => e.type === type);
    }

    /**
     * Verifica si esta stunneado
     */
    isStunned(): boolean {
        return this.hasEffectType(EffectType.STUN);
    }

    /**
     * Verifica si esta rooteado
     */
    isRooted(): boolean {
        return this.hasEffectType(EffectType.ROOT);
    }

    /**
     * Obtiene el valor total de escudo
     */
    getTotalShield(): number {
        return this.effects
            .filter(e => e.type === EffectType.SHIELD)
            .reduce((total, e) => total + e.shieldAmount, 0);
    }

    /**
     * Consume escudo al recibir dano
     * @returns Dano restante despues de absorber con escudo
     */
    absorbDamage(damage: number): number {
        let remainingDamage = damage;

        for (const effect of this.effects) {
            if (effect.type !== EffectType.SHIELD) continue;
            if (remainingDamage <= 0) break;

            if (effect.shieldAmount >= remainingDamage) {
                effect.shieldAmount -= remainingDamage;
                remainingDamage = 0;
            } else {
                remainingDamage -= effect.shieldAmount;
                effect.shieldAmount = 0;
            }
        }

        // Remover escudos vacios
        this.effects = this.effects.filter(e =>
            e.type !== EffectType.SHIELD || e.shieldAmount > 0
        );

        return remainingDamage;
    }

    /**
     * Limpia todos los efectos de un tipo
     */
    dispel(type: EffectTypeName): void {
        const toRemove = this.effects.filter(e => e.type === type);
        for (const effect of toRemove) {
            this.removeEffect(effect.id);
        }
    }

    /**
     * Limpia todos los efectos
     */
    clearAll(): void {
        while (this.effects.length > 0) {
            this.removeEffect(this.effects[0].id);
        }
    }

    /**
     * Serializa para guardado
     */
    serialize(): Array<{ id: string; name: string; type: EffectTypeName; stat: string | null; amount: number; duration: number }> {
        return this.effects.map(e => ({
            id: e.id,
            name: e.name,
            type: e.type,
            stat: e.stat,
            amount: e.amount,
            duration: e.duration
        }));
    }
}
