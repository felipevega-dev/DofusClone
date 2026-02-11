/**
 * FirebaseService.js - Servicio de Firebase para persistencia en la nube
 * Maneja autenticación y base de datos Firestore
 * Usa SDK modular v9+
 */

import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
    getAuth,
    signInAnonymously,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signInWithPopup,
    GoogleAuthProvider,
    onAuthStateChanged,
    signOut,
    updateProfile,
    type Auth,
    type User,
    type UserCredential
} from 'firebase/auth';
import {
    getFirestore,
    doc,
    setDoc,
    getDoc,
    updateDoc,
    collection,
    addDoc,
    getDocs,
    deleteDoc,
    serverTimestamp,
    type Firestore,
    type DocumentData
} from 'firebase/firestore';
import { firebaseConfig } from '../config/firebase-config.js';
import type { CharacterData } from '../types/index.js';

type CharacterCreateData = Pick<CharacterData, 'name' | 'class'> & Partial<CharacterData>;

class FirebaseService {
    app: FirebaseApp | null;
    auth: Auth | null;
    db: Firestore | null;
    currentUser: User | null;
    isInitialized: boolean;
    googleProvider: GoogleAuthProvider;
    characterCache: any[] | null;
    characterCacheTime: number;

    constructor() {
        this.app = null;
        this.auth = null;
        this.db = null; // Firestore reference
        this.currentUser = null;
        this.isInitialized = false;

        this.googleProvider = new GoogleAuthProvider();

        // Cache para reducir lecturas de Firebase
        this.characterCache = null;
        this.characterCacheTime = 0;
    }

    /**
     * Inicializa Firebase
     */
    async initialize(): Promise<boolean> {
        if (this.isInitialized) return true;

        try {
            this.app = initializeApp(firebaseConfig);
            this.auth = getAuth(this.app);
            this.db = getFirestore(this.app);

            this.isInitialized = true;
            console.log('[Firebase] Inicializado correctamente (Firestore)');

            // Monitorizar auth
            onAuthStateChanged(this.auth, (user) => {
                this.currentUser = user;
                if (user) {
                    console.log('[Firebase] Usuario conectado:', user.uid);
                } else {
                    console.log('[Firebase] Usuario desconectado');
                }
            });

            return true;

        } catch (error) {
            console.error('[Firebase] Error de inicialización:', error);
            return false;
        }
    }

    /**
     * Asegura que el servicio esté inicializado y devuelve usuario actual si existe.
     * Espera a que el estado de autenticación inicial se resuelva.
     */
    async ensureAuthenticated(): Promise<User | null> {
        if (!this.isInitialized) await this.initialize();

        // Si ya tenemos un usuario, devolverlo directamente
        if (this.currentUser) return this.currentUser;

        // Si no, esperar a que Firebase nos diga si hay alguien (max 2 seg)
        return new Promise((resolve) => {
            const unsubscribe = onAuthStateChanged(this.auth, (user) => {
                this.currentUser = user;
                unsubscribe();
                resolve(user);
            });

            // Timeout de seguridad por si Firebase tarda demasiado
            setTimeout(() => {
                unsubscribe();
                resolve(this.currentUser);
            }, 2000);
        });
    }

    // --- AUTENTICACIÓN ---

    async registerWithEmail(email: string, password: string, displayName?: string): Promise<{ success: boolean; user?: User; error?: string }> {
        try {
            if (!this.isInitialized) await this.initialize();

            const result = await createUserWithEmailAndPassword(this.auth, email, password);
            this.currentUser = result.user;

            if (displayName) {
                await updateProfile(this.currentUser, { displayName });
            }

            // Crear documento de usuario en Firestore
            await setDoc(doc(this.db, 'users', this.currentUser.uid), {
                email: email,
                displayName: displayName || '',
                createdAt: serverTimestamp()
            });

            return { success: true, user: this.currentUser };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async loginWithEmail(email: string, password: string): Promise<{ success: boolean; user?: User; error?: string }> {
        try {
            if (!this.isInitialized) await this.initialize();

            const result = await signInWithEmailAndPassword(this.auth, email, password);
            this.currentUser = result.user;

            // Actualizar lastLogin
            await updateDoc(doc(this.db, 'users', this.currentUser.uid), {
                lastLogin: serverTimestamp()
            });

            return { success: true, user: this.currentUser };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async loginWithGoogle(): Promise<{ success: boolean; user?: User; error?: string }> {
        try {
            if (!this.isInitialized) await this.initialize();

            const result = await signInWithPopup(this.auth, this.googleProvider);
            this.currentUser = result.user;

            // Verificar si existe doc de usuario, si no crearlo
            const userRef = doc(this.db, 'users', this.currentUser.uid);
            const userSnap = await getDoc(userRef);

            if (!userSnap.exists()) {
                await setDoc(userRef, {
                    email: this.currentUser.email,
                    displayName: this.currentUser.displayName,
                    createdAt: serverTimestamp(),
                    lastLogin: serverTimestamp()
                });
            } else {
                await updateDoc(userRef, {
                    lastLogin: serverTimestamp()
                });
            }

            return { success: true, user: this.currentUser };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async logout(): Promise<boolean> {
        try {
            await signOut(this.auth);
            this.currentUser = null;
            return true;
        } catch (e) {
            return false;
        }
    }

    // --- GESTIÓN DE PERSONAJES (Firestore) ---

    /**
     * Crea un nuevo personaje con la estructura optimizada
     * Solo guarda referencias de IDs, no datos completos
     */
    async createCharacter(charData: CharacterCreateData): Promise<{ success: boolean; id?: string; error?: string }> {
        try {
            const user = await this.ensureAuthenticated();
            if (!user) return { success: false, error: 'Auth required' };

            // Subcolección 'characters' dentro del documento del usuario
            const charsRef = collection(this.db, 'users', user.uid, 'characters');

            // Definir spells iniciales según la clase
            const starterSpells = this.getStarterSpells(charData.class);

            const docRef = await addDoc(charsRef, {
                // Datos básicos
                name: charData.name,
                class: charData.class,
                level: 1,
                xp: 0,
                kamas: 100,  // Kamas iniciales

                // Stats base (puntos distribuidos)
                stats: {
                    vit: 50,
                    str: 10,
                    int: 10,
                    agi: 10,
                    cha: 5,
                    wis: 5,
                    characteristicPoints: 5
                },

                // Inventario - SOLO referencias
                inventory: [
                    { itemId: 'bread', quantity: 5 },
                    { itemId: 'potion_hp', quantity: 2 }
                ],

                // Equipamiento - SOLO IDs (null = slot vacío)
                equipment: {
                    weapon: null,
                    helmet: null,
                    armor: null,
                    boots: null,
                    ring: null,
                    amulet: null
                },

                // Spells desbloqueados - SOLO IDs
                unlockedSpells: starterSpells,

                // Spells en quickbar (max 4)
                equippedSpells: starterSpells.slice(0, 4),

                // Posición
                currentMap: { x: 1, y: 1 },
                position: { gridX: 4, gridY: 4 },

                // Metadatos
                createdAt: serverTimestamp(),
                lastPlayed: serverTimestamp(),
                playTime: 0
            });

            // Invalidar caché
            this.characterCache = null;

            return { success: true, id: docRef.id };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Obtiene los spells iniciales según la clase
     */
    getStarterSpells(className: string): string[] {
        const starterSpells = {
            warrior: ['slash', 'shieldBash'],
            mage: ['spark', 'fireball'],
            archer: ['quickShot', 'retreat'],
            healer: ['minorHeal', 'purify'],
            summoner: ['summonWisp']
        };
        return starterSpells[className] || ['slash'];
    }

    async getCharacters(): Promise<any[]> {
        try {
            const user = await this.ensureAuthenticated();
            if (!user) return [];

            // Usar caché si es válido (30 segundos)
            if (this.characterCache && Date.now() - this.characterCacheTime < 30000) {
                return this.characterCache;
            }

            const charsRef = collection(this.db, 'users', user.uid, 'characters');
            const querySnapshot = await getDocs(charsRef);

            const chars = [];
            querySnapshot.forEach((doc) => {
                chars.push({ id: doc.id, ...doc.data() });
            });

            // Guardar en caché
            this.characterCache = chars;
            this.characterCacheTime = Date.now();

            return chars;
        } catch (error) {
            console.error(error);
            return [];
        }
    }

    /**
     * Elimina un personaje
     * @param {string} charId - ID del personaje a eliminar
     * @returns {boolean} Éxito de la operación
     */
    async deleteCharacter(charId: string): Promise<{ success: boolean; error?: string }> {
        try {
            const user = await this.ensureAuthenticated();
            if (!user) return { success: false, error: 'Auth required' };

            const charRef = doc(this.db, 'users', user.uid, 'characters', charId);
            await deleteDoc(charRef);

            // Invalidar caché
            this.characterCache = null;

            console.log('[Firebase] Character deleted:', charId);
            return { success: true };
        } catch (error) {
            console.error('[Firebase] Error deleting character:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Obtiene un personaje específico por ID
     * @param {string} charId - ID del personaje
     * @returns {Object|null} Datos del personaje o null
     */
    async getCharacterById(charId: string): Promise<any | null> {
        try {
            const user = await this.ensureAuthenticated();
            if (!user) return null;

            const charRef = doc(this.db, 'users', user.uid, 'characters', charId);
            const docSnap = await getDoc(charRef);

            if (docSnap.exists()) {
                return { id: docSnap.id, ...docSnap.data() };
            }
            return null;
        } catch (error) {
            console.error('[Firebase] Error getting character:', error);
            return null;
        }
    }

    /**
     * Actualiza el progreso de un personaje (stats, XP, nivel, hechizos)
     * @param {string} charId - ID del personaje
     * @param {Object} progressData - Datos a actualizar
     * @returns {boolean} Éxito de la operación
     */
    async updateCharacterProgress(charId: string, progressData: any): Promise<boolean> {
        try {
            const user = await this.ensureAuthenticated();
            if (!user) return false;

            const charRef = doc(this.db, 'users', user.uid, 'characters', charId);

            await updateDoc(charRef, {
                ...progressData,
                lastUpdated: serverTimestamp()
            });

            // Invalidar caché
            this.characterCache = null;

            console.log('[Firebase] Character progress updated:', charId);
            return true;
        } catch (error) {
            console.error('[Firebase] Error updating character progress:', error);
            return false;
        }
    }

    /**
     * Actualiza solo la experiencia y nivel del personaje
     * @param {string} charId - ID del personaje
     * @param {number} xp - Nueva experiencia total
     * @param {number} level - Nuevo nivel
     * @param {Array} spells - Hechizos desbloqueados (IDs)
     */
    async updateCharacterXP(charId: string, xp: number, level: number, spells: string[] | null = null, spellPoints?: number, spellLevels?: Record<string, number>): Promise<boolean> {
        const data: Record<string, unknown> = { xp, level };
        if (spells) data.spells = spells;
        if (spellPoints !== undefined) data.spellPoints = spellPoints;
        if (spellLevels) data.spellLevels = spellLevels;
        return await this.updateCharacterProgress(charId, data);
    }

    /**
     * Actualiza los stats del personaje
     * @param {string} charId - ID del personaje
     * @param {Object} stats - Stats a actualizar
     */
    async updateCharacterStats(charId: string, stats: Record<string, unknown>): Promise<boolean> {
        return await this.updateCharacterProgress(charId, { stats } as Record<string, unknown>);
    }

    /**
     * Guarda la posición del personaje en el mundo
     * @param {string} charId - ID del personaje
     * @param {Object} zone - Zona actual {x, y}
     * @param {Object} position - Posición en la zona {gridX, gridY}
     */
    async updateCharacterPosition(charId: string, zone: Record<string, unknown>, position: Record<string, unknown>): Promise<boolean> {
        return await this.updateCharacterProgress(charId, { zone, position } as Record<string, unknown>);
    }

    // --- SAVE/LOAD GAME (Firestore) ---

    async saveToCloud(saveData: Record<string, unknown>, slotName: string = 'slot1'): Promise<boolean> {
        try {
            const user = await this.ensureAuthenticated();
            if (!user) return false;

            const slotRef = doc(this.db, 'users', user.uid, 'saveSlots', slotName);

            await setDoc(slotRef, {
                ...saveData,
                timestamp: serverTimestamp(),
                lastModified: new Date().toISOString()
            });

            console.log('[Firebase] Save guardado (Firestore):', slotName);
            return true;
        } catch (error) {
            console.error('[Firebase] Save error:', error);
            return false;
        }
    }

    async loadFromCloud(slotName: string = 'slot1'): Promise<DocumentData | null> {
        try {
            const user = await this.ensureAuthenticated();
            if (!user) return null;

            const slotRef = doc(this.db, 'users', user.uid, 'saveSlots', slotName);
            const docSnap = await getDoc(slotRef);

            if (docSnap.exists()) {
                console.log('[Firebase] Save cargado (Firestore):', slotName);
                return docSnap.data();
            } else {
                console.log('[Firebase] Save no encontrado:', slotName);
                return null;
            }
        } catch (error) {
            console.error('[Firebase] Load error:', error);
            return null;
        }
    }

    // Compatibilidad
    isAuthenticated(): boolean { return !!this.currentUser; }
    getCurrentUser(): User | null { return this.currentUser; }
    async Login(): Promise<User | null> { return await this.ensureAuthenticated(); } // Alias
    async saveGameData(data: Record<string, unknown>): Promise<{ success: boolean }> {
        const result = await this.saveToCloud(data);
        return { success: result };
    }
    async loadGameData(): Promise<{ success: boolean; data: DocumentData | null }> {
        const data = await this.loadFromCloud();
        return { success: !!data, data: data };
    }

    // Para DataManager
    async loadCharacter(userId: string, characterId: string): Promise<(CharacterData & { id: string }) | null> {
        return await this.getCharacterById(characterId);
    }

    async saveCharacter(userId: string, characterData: CharacterData & { id: string }): Promise<boolean> {
        if (!characterData.id) return false;
        return await this.updateCharacterProgress(characterData.id, characterData as any);
    }
}

export const firebaseService = new FirebaseService();
