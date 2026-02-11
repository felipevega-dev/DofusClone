import { defineConfig, type Plugin } from 'vite';
import { resolve } from 'path';

/**
 * Plugin para migración gradual JS → TS.
 * Si un import pide './Foo.js' y no existe, prueba './Foo.ts'.
 */
function jsToTsResolve(): Plugin {
    return {
        name: 'vite-plugin-js-to-ts',
        enforce: 'pre' as const,
        async resolveId(this: any, source: string, importer: string | undefined, options: any) {
            if (!source.endsWith('.js') || !importer) return null;
            const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
            if (resolved) return resolved;
            const tsSource = source.replace(/\.js$/, '.ts');
            return this.resolve(tsSource, importer, { ...options, skipSelf: true });
        }
    };
}

export default defineConfig({
    plugins: [jsToTsResolve()],
    resolve: {
        alias: {
            '@core': resolve(__dirname, 'src/core'),
            '@entities': resolve(__dirname, 'src/entities'),
            '@components': resolve(__dirname, 'src/components'),
            '@managers': resolve(__dirname, 'src/managers'),
            '@systems': resolve(__dirname, 'src/systems'),
            '@services': resolve(__dirname, 'src/services'),
            '@scenes': resolve(__dirname, 'src/scenes'),
            '@ui': resolve(__dirname, 'src/ui'),
            '@utils': resolve(__dirname, 'src/utils'),
            '@config': resolve(__dirname, 'src/config'),
            '@data': resolve(__dirname, 'src/data'),
            '@styles': resolve(__dirname, 'src/styles'),
        },
    },
    server: {
        port: 3000,
        open: true,
    },
    build: {
        outDir: 'dist',
        sourcemap: true,
        chunkSizeWarningLimit: 1000,
        rollupOptions: {
            output: {
                manualChunks(id: string) {
                    if (!id.includes('node_modules')) return undefined;
                    if (id.includes('phaser')) return 'phaser';
                    if (id.includes('firebase')) return 'firebase';
                    if (id.includes('phaser3-rex-plugins')) return 'rexui';
                    return 'vendor';
                }
            }
        }
    },
});
