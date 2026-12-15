<script setup>
import { ref } from 'vue'
import { useVidStore } from '@/stores/user'
import Header from './components/Header.vue'
import Page from '../Home/components/Page.vue'

defineOptions({ name: 'DramaDetail' })

const vid = useVidStore().getVid
const firstEpisode = ref(null)
</script>

<template>
    <div class="detail-container">
        <div class="top">
            <div class="header-container">
                <div class="content" @click.stop.prevent="$router.back">
                    <el-icon style="vertical-align: middle" size="22px"><ArrowLeft /></el-icon>
                </div>
                <div class="content">剧集信息</div>
                <div class="content">
                    <el-icon style="vertical-align: middle" size="22px"><Share /></el-icon>
                </div>
            </div>
            <Header
                v-if="firstEpisode"
                :vid="vid"
                :episode_total="firstEpisode.episode_total"
                :title="firstEpisode.title"
                :img="firstEpisode.img"
            />
        </div>
        <div class="page">
            <Page :vid="vid" :size="true" @loaded="firstEpisode = $event" />
        </div>
    </div>
</template>

<style lang="scss" scoped>
.detail-container {
    background-color: $tiktok-background-color-1;
    color: $text-color-1;
    width: 100%;
    height: 100vh;
    position: relative;

    .top {
        position: absolute;
        top: 0;
        height: calc($detail-top-height + 50px);
        width: 100%;
        // border: gold solid 3px;
        padding: 0 15px;

        overflow: hidden;
        .header-container {
            height: 50px;
            padding: 0 10px;
            background-color: $tiktok-background-color-1;
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 15px;
            color: $text-color-1;
            border-bottom: rgba(248, 248, 248, 0.127) solid 0.5px;
            font-weight: bolder;
            font-size: 1.1rem;
            // opacity: 0.95;
        }
    }

    .page {
        height: calc(100vh - $detail-top-height - 40px);
        width: 100%;
        // border: red solid 3px;
        position: absolute;
        bottom: 0;
        padding: 0 15px;
    }
}
</style>
