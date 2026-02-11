/**
 * AudioManager.js - Sistema de audio con Web Audio API
 * Maneja música de fondo y efectos de sonido con transiciones suaves
 */

import type Phaser from 'phaser';
import { gameData } from '../core/GameState.js';

export class AudioManager {
    scene: Phaser.Scene;
    currentMusic: Phaser.Sound.BaseSound | null;
    currentMusicKey: string | null;
    isMuted: boolean;
    masterVolume: number;
    musicVolume: number;
    sfxVolume: number;
    fadeDuration: number;
    sfxCache: Record<string, Phaser.Sound.BaseSound>;
    audioAssets: {
        music: Record<string, string | null>;
        sfx: Record<string, string | null>;
    };
    hasAudio: boolean;
    _targetMusicKey: string | null;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;

        // Estado actual
        this.currentMusic = null;
        this.currentMusicKey = null;

        // Cargar configuración guardada
        this.isMuted = gameData.audioSettings.muted || false;
        this.masterVolume = gameData.audioSettings.masterVolume || 0.5;
        this.musicVolume = gameData.audioSettings.musicVolume || 0.3;
        this.sfxVolume = gameData.audioSettings.sfxVolume || 0.6;

        // Duración de fade en ms
        this.fadeDuration = 1000;

        // Cache de efectos de sonido
        this.sfxCache = {};

        // URLs de audio (placeholder - reemplazar con assets reales)
        this.audioAssets = {
            music: {
                exploration: 'src/assets/audio/inicio.mp3',
                combat: 'src/assets/audio/combat.mp3',
                victory: 'src/assets/audio/victory.mp3',
                defeat: 'src/assets/audio/defeat.mp3'
            },
            sfx: {
                click: null,       // 'assets/audio/sfx/click.wav'
                hit: 'src/assets/audio/sounds/ouch1.mp3',
                spell: null,       // 'assets/audio/sfx/spell.wav'
                heal: null,        // 'assets/audio/sfx/heal.wav'
                levelUp: null,     // 'assets/audio/sfx/levelup.wav'
                step: null,        // 'assets/audio/sfx/step.wav'
                death: null        // 'assets/audio/sfx/death.wav'
            }
        };

        // Flag para indicar si hay audio disponible
        this.hasAudio = false;
        this._targetMusicKey = null;
    }

    /**
     * Inicializa el sistema de audio
     */
    init(): void {
        // Asegurar que tenemos la configuración más reciente
        gameData.loadSettings();
        this.refreshSettings();

        // Verificar si hay assets de audio configurados
        this.hasAudio = Object.values(this.audioAssets.music).some(url => url !== null);

        if (!this.hasAudio) {
            console.log('[AudioManager] No hay assets de audio configurados');
            console.log('[AudioManager] Para activar audio, configura las URLs en audioAssets');
        }

        // Escuchar eventos del juego
        this.setupEventListeners();
    }

    /**
     * Configura listeners de eventos
     */
    setupEventListeners(): void {
        // Cambio de estado del juego
        this.scene.events.on('combat-started', () => {
            this.playMusic('combat');
        });

        this.scene.events.on('combat-ended', (data) => {
            if (data.result === 'victory') {
                // No music change for victory, keep previous or go to exploration
                // User requested no victory music
                this.playMusic('exploration');
            } else {
                this.playMusic('defeat');
            }
        });

        // Efectos de sonido
        this.scene.events.on('player-moved', () => {
            this.playSFX('step');
        });

        this.scene.events.on('player-damaged', () => {
            this.playSFX('hit');
        });

        this.scene.events.on('spell-cast', () => {
            this.playSFX('spell');
        });

        this.scene.events.on('player-healed', () => {
            this.playSFX('heal');
        });

        this.scene.events.on('player-level-up', () => {
            this.playSFX('levelUp');
        });

        this.scene.events.on('enemy-died', () => {
            this.playSFX('death');
        });
    }

    /**
     * Reproduce música con fade
     */
    /**
     * Refresca la configuración desde gameData
     */
    refreshSettings(): void {
        this.isMuted = gameData.audioSettings.muted;
        this.masterVolume = gameData.audioSettings.masterVolume;
        this.musicVolume = gameData.audioSettings.musicVolume;
        this.sfxVolume = gameData.audioSettings.sfxVolume;
    }

    /**
     * Reproduce música con fade
     */
    playMusic(key: string): void {
        this.refreshSettings();

        if (!this.hasAudio || this.isMuted) return;

        const url = this.audioAssets.music[key];
        if (!url) {
            // console.log(`[AudioManager] Música '${key}' no disponible`);
            return;
        }

        // Si ya estamos tocando esta música o estamos transicionando a ella, ignorar
        if ((this.currentMusicKey === key && this.currentMusic?.isPlaying) || this._targetMusicKey === key) {
            return;
        }

        this._targetMusicKey = key; // Marcar intención

        // Función para iniciar la siguiente pista
        const startNext = () => {
            if (this._targetMusicKey === key) { // Verificar que seguimos queriendo esta pista
                this._targetMusicKey = null;
                this.startNewMusic(key, url);
            }
        };

        // Fade out música actual
        if (this.currentMusic) {
            // Detener cualquier tween anterior en esta música (ej. fade in incompleto)
            this.scene.tweens.killTweensOf(this.currentMusic);

            this.fadeOut(this.currentMusic, () => {
                this.currentMusic.stop();
                this.currentMusic.destroy(); // Limpiar recurso
                this.currentMusic = null;
                startNext();
            });
        } else {
            startNext();
        }
    }

    /**
     * Inicia nueva música con fade in
     */
    startNewMusic(key: string, url: string): void {
        // Verificar si ya está cargada
        if (!this.scene.cache.audio.exists(key)) {
            // Cargar y reproducir
            this.scene.load.audio(key, url);
            this.scene.load.once('complete', () => {
                this.playLoadedMusic(key);
            });
            this.scene.load.start();
        } else {
            this.playLoadedMusic(key);
        }
    }

    /**
     * Reproduce música ya cargada
     */
    playLoadedMusic(key: string): void {
        this.refreshSettings(); // Asegurar volumen actualizado antes de tocar

        this.currentMusic = this.scene.sound.add(key, {
            volume: 0,
            loop: true
        });

        // Ensure volume is 0 before playing to prevent spikes
        (this.currentMusic as any).setVolume(0);

        // Play with 0 volume explicitly in config as well
        this.currentMusic.play({ volume: 0 });
        this.currentMusicKey = key;

        // Fade in from 0 to target
        this.scene.tweens.add({
            targets: this.currentMusic,
            volume: { from: 0, to: this.musicVolume * this.masterVolume },
            duration: this.fadeDuration
        });
    }

    /**
     * Fade out de un sonido
     */
    fadeOut(sound: Phaser.Sound.BaseSound, onComplete: () => void): void {
        this.scene.tweens.add({
            targets: sound,
            volume: 0,
            duration: this.fadeDuration,
            onComplete: onComplete
        });
    }

    /**
     * Fade in de un sonido helper
     */
    fadeIn(sound: Phaser.Sound.BaseSound, targetVolume: number): void {
        this.scene.tweens.add({
            targets: sound,
            volume: targetVolume,
            duration: this.fadeDuration
        });
    }

    /**
     * Reproduce un efecto de sonido
     */
    playSFX(key: string): void {
        this.refreshSettings();

        if (!this.hasAudio || this.isMuted) return;

        const url = this.audioAssets.sfx[key];
        if (!url) {
            // console.log(`[AudioManager] SFX '${key}' no disponible`);
            return;
        }

        // Verificar cache
        if (!this.scene.cache.audio.exists(key)) {
            this.scene.load.audio(key, url);
            this.scene.load.once('complete', () => {
                this.playLoadedSFX(key);
            });
            this.scene.load.start();
        } else {
            this.playLoadedSFX(key);
        }
    }

    /**
     * Reproduce SFX cargado
     */
    playLoadedSFX(key: string): void {
        const sfx = this.scene.sound.add(key, {
            volume: this.sfxVolume * this.masterVolume
        });
        sfx.play();
    }

    /**
     * Genera un tono simple con Web Audio API (fallback sin assets)
     */
    playTone(frequency: number = 440, duration: number = 0.2, type: OscillatorType = 'sine'): void {
        try {
            this.refreshSettings();
            if (this.isMuted) return;

            const audioContext = (this.scene.sound as any).context;
            if (!audioContext) return;

            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            oscillator.type = type;
            oscillator.frequency.value = frequency;

            const volume = this.sfxVolume * this.masterVolume * 0.1;
            gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);

            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + duration);
        } catch (e) {
            // Web Audio no disponible
        }
    }

    /**
     * Tonos predefinidos para eventos (sin assets)
     */
    playEventTone(event: string): void {
        switch (event) {
            case 'click':
                this.playTone(800, 0.05, 'square');
                break;
            case 'hit':
                this.playTone(200, 0.15, 'sawtooth');
                break;
            case 'spell':
                this.playTone(600, 0.2, 'sine');
                this.playTone(800, 0.2, 'sine');
                break;
            case 'heal':
                this.playTone(523, 0.15, 'sine');
                this.playTone(659, 0.15, 'sine');
                break;
            case 'levelUp':
                this.playTone(523, 0.1, 'square');
                setTimeout(() => this.playTone(659, 0.1, 'square'), 100);
                setTimeout(() => this.playTone(784, 0.2, 'square'), 200);
                break;
            case 'victory':
                this.playTone(523, 0.15, 'square');
                setTimeout(() => this.playTone(659, 0.15, 'square'), 150);
                setTimeout(() => this.playTone(784, 0.15, 'square'), 300);
                setTimeout(() => this.playTone(1047, 0.3, 'square'), 450);
                break;
        }
    }

    /**
     * Mute/Unmute
     */
    toggleMute(): boolean {
        this.isMuted = !this.isMuted;
        gameData.audioSettings.muted = this.isMuted;
        gameData.saveSettings();

        // Sync instance state
        this.refreshSettings();

        if (this.currentMusic) {
            (this.currentMusic as any).setMute(this.isMuted);
        }

        return this.isMuted;
    }

    /**
     * Get mute status
     */
    isMusicMuted(): boolean {
        // Return reliable source of truth
        return gameData.audioSettings.muted;
    }

    /**
     * Ajusta volumen master
     */
    setMasterVolume(volume: number): void {
        this.masterVolume = Math.max(0, Math.min(1, volume));
        gameData.audioSettings.masterVolume = this.masterVolume;
        gameData.saveSettings();

        if (this.currentMusic) {
            (this.currentMusic as any).setVolume(this.musicVolume * this.masterVolume);
        }
    }

    /**
     * Ajusta volumen de música
     */
    setMusicVolume(volume: number): void {
        this.musicVolume = Math.max(0, Math.min(1, volume));
        gameData.audioSettings.musicVolume = this.musicVolume;
        gameData.saveSettings();

        if (this.currentMusic) {
            (this.currentMusic as any).setVolume(this.musicVolume * this.masterVolume);
        }
    }

    /**
     * Ajusta volumen de efectos
     */
    setSFXVolume(volume: number): void {
        this.sfxVolume = Math.max(0, Math.min(1, volume));
        gameData.audioSettings.sfxVolume = this.sfxVolume;
        gameData.saveSettings();
    }

    /**
     * Detiene toda la música
     */
    stopAll(): void {
        if (this.currentMusic) {
            this.scene.tweens.killTweensOf(this.currentMusic);
            this.currentMusic.stop();
            this.currentMusic.destroy(); // Ensure object is destroyed
            this.currentMusic = null;
            this.currentMusicKey = null;
            this._targetMusicKey = null;
        }
    }

    /**
     * Limpieza de recursos
     */
    destroy(): void {
        this.stopAll();
        // Remove listeners if any global ones were added (currently only scene events which are auto-cleared)
    }
}
