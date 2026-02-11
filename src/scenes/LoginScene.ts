/**
 * LoginScene.js - Escena de inicio de sesión
 * Gestiona el formulario HTML superpuesto
 */

import Phaser from 'phaser';
import { firebaseService } from '../services/FirebaseService.js';
import { gameData } from '../core/GameState.js';

export class LoginScene extends Phaser.Scene {
    overlay: HTMLElement | null;
    loginForm: HTMLElement | null;
    registerForm: HTMLElement | null;
    msg: HTMLElement | null;

    constructor() {
        super({ key: 'LoginScene' });
    }

    create() {
        // El overlay ahora tiene la clase 'visible' para animar
        this.overlay = document.getElementById('login-overlay');
        this.loginForm = document.getElementById('login-form');
        this.registerForm = document.getElementById('register-form');
        this.msg = document.getElementById('login-msg');

        if (this.overlay) {
            this.overlay.style.display = 'flex';
            // Pequeño delay para permitir transición CSS
            setTimeout(() => {
                this.overlay.classList.add('visible');
            }, 50);
        }

        this.bindEvents();
        this.checkSession();
    }

    bindEvents() {
        // Toggle Forms
        const toRegister = document.getElementById('to-register');
        if (toRegister) {
            toRegister.onclick = () => {
                if (this.loginForm) this.loginForm.style.display = 'none';
                if (this.registerForm) this.registerForm.style.display = 'block';
                if (this.msg) this.msg.textContent = '';
            };
        }

        const toLogin = document.getElementById('to-login');
        if (toLogin) {
            toLogin.onclick = () => {
                if (this.registerForm) this.registerForm.style.display = 'none';
                if (this.loginForm) this.loginForm.style.display = 'block';
                if (this.msg) this.msg.textContent = '';
            };
        }

        // Login
        const loginBtn = document.getElementById('login-btn');
        if (loginBtn) {
            loginBtn.onclick = async () => {
                const emailInput = document.getElementById('email-input') as HTMLInputElement | null;
                const passInput = document.getElementById('password-input') as HTMLInputElement | null;
                const email = emailInput ? emailInput.value.trim() : '';
                const pass = passInput ? passInput.value : '';

                if (!email || !pass) {
                    this.showError('Ingresa correo y contraseña');
                    return;
                }

                this.showFeedback('Conectando al servidor...', '#2196f3');
                const result = await firebaseService.loginWithEmail(email, pass);

                if (result.success) {
                    this.onLoginSuccess();
                } else {
                    this.showError(this.mapAuthError(result.error));
                }
            };
        }

        // Register
        const registerBtn = document.getElementById('register-btn');
        if (registerBtn) {
            registerBtn.onclick = async () => {
                const nameInput = document.getElementById('reg-name') as HTMLInputElement | null;
                const emailInput = document.getElementById('reg-email') as HTMLInputElement | null;
                const passInput = document.getElementById('reg-pass') as HTMLInputElement | null;
                const name = nameInput ? nameInput.value.trim() : '';
                const email = emailInput ? emailInput.value.trim() : '';
                const pass = passInput ? passInput.value : '';

                if (!name || !email || !pass) {
                    this.showError('Todos los campos son obligatorios');
                    return;
                }

                if (pass.length < 6) {
                    this.showError('La contraseña debe tener 6 caracteres o más');
                    return;
                }

                this.showFeedback('Creando tu leyenda...', '#4caf50');
                const result = await firebaseService.registerWithEmail(email, pass, name);

                if (result.success) {
                    this.onLoginSuccess();
                } else {
                    this.showError(this.mapAuthError(result.error));
                }
            };
        }

        // Google
        const googleBtn = document.getElementById('google-btn');
        if (googleBtn) {
            googleBtn.onclick = async () => {
                this.showFeedback('Contactando con Google...', '#db4437');
                const result = await firebaseService.loginWithGoogle();

                if (result.success) {
                    this.onLoginSuccess(true);
                } else {
                    this.showError('Google Error: ' + result.error);
                }
            };
        }
    }

    async checkSession() {
        this.showFeedback('Verificando pergaminos...', 'gray');
        const user = await firebaseService.ensureAuthenticated();
        if (user && !user.isAnonymous) {
            this.onLoginSuccess();
        } else {
            this.msg.textContent = '';
        }
    }

    async onLoginSuccess(isGoogle = false) {
        this.showFeedback('¡Bienvenido, aventurero!', '#4caf50');

        // Verificar si tenemos un personaje guardado para Auto-Login
        const lastCharId = localStorage.getItem('tactical_rpg_last_char_id');
        let autoLoginSuccess = false;

        if (lastCharId) {
            this.showFeedback('Retomando tu aventura...', '#2196f3');
            const character = await firebaseService.getCharacterById(lastCharId);
            if (character) {
                gameData.selectedCharacter = character;
                autoLoginSuccess = true;
            } else {
                // Si el personaje ya no existe, limpiar
                localStorage.removeItem('tactical_rpg_last_char_id');
            }
        }

        // Transición de salida
        if (this.overlay) {
            this.overlay.classList.remove('visible');
            setTimeout(() => {
                this.overlay.style.display = 'none';
            }, 300);
        }

        const passInput = document.getElementById('password-input') as HTMLInputElement | null;
        const regPassInput = document.getElementById('reg-pass') as HTMLInputElement | null;
        if (passInput) passInput.value = '';
        if (regPassInput) regPassInput.value = '';

        this.time.delayedCall(500, () => {
            if (autoLoginSuccess) {
                this.scene.start('WorldScene');
            } else {
                // Transición normal
                this.scene.start('ServerSelectionScene');
            }
        });
    }

    showError(text) {
        if (this.msg) {
            this.msg.textContent = '❌ ' + text;
            this.msg.style.color = 'var(--error-color)';
        }
    }

    showFeedback(text, color) {
        if (this.msg) {
            this.msg.textContent = text;
            this.msg.style.color = color || 'var(--text-color)';
        }
    }

    mapAuthError(code) {
        if (code.includes('auth/invalid-email')) return 'Email inválido';
        if (code.includes('auth/user-not-found')) return 'Usuario no encontrado';
        if (code.includes('auth/wrong-password')) return 'Contraseña incorrecta';
        if (code.includes('auth/email-already-in-use')) return 'Email ya registrado';
        if (code.includes('auth/weak-password')) return 'Contraseña muy débil (min 6 chars)';
        return code;
    }

    /**
     * Limpieza al salir de la escena
     */
    shutdown() {
        // Limpiar handlers del DOM para evitar memory leaks
        const loginBtn = document.getElementById('login-btn');
        const registerBtn = document.getElementById('register-btn');
        const googleBtn = document.getElementById('google-btn');
        const toRegister = document.getElementById('to-register');
        const toLogin = document.getElementById('to-login');

        if (loginBtn) loginBtn.onclick = null;
        if (registerBtn) registerBtn.onclick = null;
        if (googleBtn) googleBtn.onclick = null;
        if (toRegister) toRegister.onclick = null;
        if (toLogin) toLogin.onclick = null;
    }
}
