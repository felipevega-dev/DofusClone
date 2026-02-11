/**
 * Firebase Config
 * Contiene las credenciales del proyecto
 */

export interface FirebaseConfig {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
    measurementId: string;
}

export const firebaseConfig: FirebaseConfig = {
    apiKey: "AIzaSyAR6vbqzCVfeKcOxsD3z5dmsyILzRvqR6w",
    authDomain: "rpggame-a08ee.firebaseapp.com",
    projectId: "rpggame-a08ee",
    storageBucket: "rpggame-a08ee.firebasestorage.app",
    messagingSenderId: "14842791388",
    appId: "1:14842791388:web:b9ec0466c085678ce77b19",
    measurementId: "G-6Z6M442GKN"
};
