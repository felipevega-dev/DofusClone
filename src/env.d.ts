/// <reference types="vite/client" />

type FirebaseEnvVar = string | undefined;

interface ImportMetaEnv {
    readonly VITE_FIREBASE_API_KEY: FirebaseEnvVar;
    readonly VITE_FIREBASE_AUTH_DOMAIN: FirebaseEnvVar;
    readonly VITE_FIREBASE_PROJECT_ID: FirebaseEnvVar;
    readonly VITE_FIREBASE_STORAGE_BUCKET: FirebaseEnvVar;
    readonly VITE_FIREBASE_MESSAGING_SENDER_ID: FirebaseEnvVar;
    readonly VITE_FIREBASE_APP_ID: FirebaseEnvVar;
    readonly VITE_FIREBASE_MEASUREMENT_ID: FirebaseEnvVar;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
