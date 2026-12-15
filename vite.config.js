/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import react from '@vitejs/plugin-react'
import vueDevTools from 'vite-plugin-vue-devtools'
import { visualizer } from 'rollup-plugin-visualizer'
import ViteImagemin from 'vite-plugin-imagemin'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

const ViteImageminOptions = {
    webp: {
        quality: 85,
    },
    gifsicle: {
        optimizationLevel: 3,
        interlaced: false,
    },
    optipng: {
        optimizationLevel: 7,
    },
    mozjpeg: {
        quality: 80,
    },
    pngquant: {
        quality: [0.6, 0.8],
        speed: 4,
    },
    svgo: {
        plugins: [
            {
                removeViewBox: false,
            },
        ],
    },
}

export default defineConfig(({ mode }) => {
    console.log('当前开发模式：', mode, ' @替换为:', new URL('./src', import.meta.url).pathname)

    const plugins = [
        vue(),
        react(),
        vueDevTools(),
        AutoImport({
            resolvers: [ElementPlusResolver()],
        }),
        Components({
            resolvers: [ElementPlusResolver()],
        }),
        ViteImagemin(ViteImageminOptions),
    ]

    // 只在开发模式下添加 visualizer
    if (mode === 'development' || mode === 'analyze') {
        plugins.push(
            visualizer({
                emitFile: true,
                filename: 'stats.html',
                open: true, // 自动在浏览器打开分析报告
            }),
        )
    }

    return {
        plugins,
        base: '/yike/',
        resolve: {
            alias: {
                '@': fileURLToPath(new URL('./src', import.meta.url)),
            },
        },
        css: {
            preprocessorOptions: {
                scss: {
                    additionalData: (content, file) => {
                        // Avoid module loop for var.scss itself
                        if (file.includes('var.scss')) {
                            return content
                        }
                        return `@use "@/styles/var.scss" as *;\n${content}`
                    },
                },
            },
        },
        test: {
            exclude: ['**/node_modules/**', '**/dist/**'],
        },
        build: {
            // 设置 Base64 内联阈值 (16KB 以下转 Base64)
            assetsInlineLimit: 1024 * 16,
            target: 'es2020',
            rollupOptions: {
                input: {
                    main: fileURLToPath(new URL('./index.html', import.meta.url)),
                    react: fileURLToPath(new URL('./src-react/index.html', import.meta.url)),
                },
                external: ['video.js'],
            },
        },
    }
})
