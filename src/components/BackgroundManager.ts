/**
 * BackgroundManager
 * Manages the dynamic sky and cloud system for the game
 */
import Phaser from 'phaser';
export class BackgroundManager {
    scene: Phaser.Scene;
    skyGraphics: Phaser.GameObjects.Graphics | null;
    clouds: Array<{ container: Phaser.GameObjects.Container; speed: number }>;
    resizeSky: ((gameSize: Phaser.Structs.Size) => void) | null;

    constructor(scene) {
        this.scene = scene;
        this.skyGraphics = null;
        this.clouds = [];
        this.resizeSky = null;
    }

    /**
     * Initialize the background system
     * @param {Object} config - Background configuration {top: color, bottom: color}
     */
    init(config = { top: 0x87CEEB, bottom: 0xE0F7FA }) {
        this.createSky(config);
        this.createClouds();
    }

    /**
     * Create the gradient sky background
     * @param {Object} config - Sky configuration {top: color, bottom: color}
     */
    createSky(config = { top: 0x87CEEB, bottom: 0xE0F7FA }) {
        const width = this.scene.scale.width;
        const height = this.scene.scale.height;

        if (this.skyGraphics) {
            this.skyGraphics.clear();
        } else {
            this.skyGraphics = this.scene.add.graphics();
            this.skyGraphics.setDepth(-1000);
            this.skyGraphics.setScrollFactor(0);
        }

        // Gradient fill
        this.skyGraphics.fillGradientStyle(config.top, config.top, config.bottom, config.bottom, 1);
        this.skyGraphics.fillRect(0, 0, width, height);

        // Update on resize
        this.scene.scale.off('resize', this.resizeSky, this);
        this.resizeSky = (gameSize) => {
            if (this.skyGraphics) {
                this.skyGraphics.clear();
                this.skyGraphics.fillGradientStyle(config.top, config.top, config.bottom, config.bottom, 1);
                this.skyGraphics.fillRect(0, 0, gameSize.width, gameSize.height);
            }
        };
        this.scene.scale.on('resize', this.resizeSky, this);
    }

    /**
     * Update background colors (for zone transitions)
     * @param {Object} bgConfig - Background configuration
     */
    updateBackground(bgConfig) {
        this.createSky(bgConfig);
    }

    /**
     * Initialize the cloud system
     */
    createClouds() {
        this.clouds = [];
        // Create initial clouds
        for (let i = 0; i < 8; i++) {
            this.spawnCloud(true);
        }
    }

    /**
     * Spawn a single cloud
     * @param {Boolean} startRandom - Whether to start at random position or off-screen
     */
    spawnCloud(startRandom = false) {
        const y = Phaser.Math.Between(0, this.scene.scale.height * 0.6);
        let x;
        if (startRandom) {
            x = Phaser.Math.Between(0, this.scene.scale.width);
        } else {
            // Start off-screen to the left
            x = -200;
        }

        const container = this.scene.add.container(x, y);
        container.setDepth(-900); // In front of sky, behind map
        container.setScrollFactor(0.1); // Subtle parallax effect

        const cloudGfx = this.scene.add.graphics();
        cloudGfx.fillStyle(0xffffff, 0.8);

        // Form cloud with multiple circles
        const parts = Phaser.Math.Between(3, 6);
        for (let i = 0; i < parts; i++) {
            const ox = Phaser.Math.Between(-30, 30);
            const oy = Phaser.Math.Between(-15, 15);
            const radius = Phaser.Math.Between(20, 40);
            cloudGfx.fillCircle(ox, oy, radius);
        }

        container.add(cloudGfx);

        const speed = Phaser.Math.FloatBetween(5, 15);
        const scale = Phaser.Math.FloatBetween(0.5, 1.2);
        container.setScale(scale);

        this.clouds.push({
            container: container,
            speed: speed
        });
    }

    /**
     * Update cloud positions (call in scene update loop)
     * @param {Number} delta - Time delta
     */
    updateClouds(delta) {
        if (!this.clouds) return;

        // Move clouds
        for (let i = this.clouds.length - 1; i >= 0; i--) {
            const cloud = this.clouds[i];
            cloud.container.x += cloud.speed * (delta / 1000);

            // Remove if off-screen and spawn new
            if (cloud.container.x > this.scene.scale.width + 200) {
                cloud.container.destroy();
                this.clouds.splice(i, 1);
                this.spawnCloud();
            }
        }
    }

    /**
     * Clean up resources
     */
    destroy() {
        if (this.skyGraphics) {
            this.skyGraphics.destroy();
            this.skyGraphics = null;
        }

        for (const cloud of this.clouds) {
            if (cloud.container) {
                cloud.container.destroy();
            }
        }
        this.clouds = [];

        if (this.resizeSky) {
            this.scene.scale.off('resize', this.resizeSky, this);
            this.resizeSky = null;
        }
    }
}
