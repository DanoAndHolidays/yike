<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { debounce } from 'lodash-es'
import { ElMessage } from 'element-plus'
import { useAppStore } from '@/stores/app'
import { useDramaInfo } from '@/stores/useDramaInfo'
import { createMessage } from '@/utils/message'
import createVideoQueue from '@/utils/handleVideo'
import LoadingPage from './LoadingPage.vue'
import PlayBar from './PlayBar.vue'

defineOptions({ name: 'VideoFeed' })

const appStore = useAppStore()
const dramaInfo = useDramaInfo()
const { vid, eid } = useRoute().params
let nextPage = createVideoQueue(vid, eid)
let disposed = false

const isDragging = ref(false)
const currentY = ref(0)
const offsetY = ref(0)
const SWIPE_THRESHOLD = 80

const curIndex = ref(0)
const videoInfoList = ref([])
const videoElement = ref(null)
const loading = ref(false)
const loadMessage = ref('')
const pageNumber = ref(0)

async function loadPage() {
    if (loading.value || disposed) return
    loading.value = true
    loadMessage.value = ''
    try {
        const page = await nextPage()
        if (disposed) return
        if (!page.length) {
            if (videoInfoList.value.length) {
                ElMessage.info(vid && eid ? '已是最后一集' : '暂无更多视频')
            } else {
                loadMessage.value = '暂无可播放的剧集'
            }
            return
        }
        page.forEach((item) => dramaInfo.updateDramaInfo(item))
        videoInfoList.value = page
        pageNumber.value++
        curIndex.value = 0
        await nextTick()
        scrollToCurrent(false)
    } catch {
        if (disposed) return
        if (videoInfoList.value.length) {
            ElMessage.error('加载失败，请再次上滑重试')
        } else {
            loadMessage.value = '视频加载失败，请稍后重试'
        }
    } finally {
        loading.value = false
        if (!disposed) appStore.setIsReady()
    }
}

function retry() {
    nextPage = createVideoQueue(vid, eid)
    loadPage()
}

const next = () => {
    if (loading.value || !videoInfoList.value.length) return
    if (curIndex.value < videoInfoList.value.length - 1) {
        curIndex.value++
        scrollToCurrent()
    } else {
        loadPage()
    }
}

const prev = () => {
    if (loading.value || !videoInfoList.value.length) return
    if (curIndex.value > 0) {
        curIndex.value--
        scrollToCurrent()
    } else {
        createMessage('到顶了')
    }
}

function scrollToCurrent(smooth = true) {
    const container = videoElement.value
    container?.scrollTo({
        top: curIndex.value * container.clientHeight,
        behavior: smooth ? 'smooth' : 'instant',
    })
}

const moveWithScroll = debounce(() => {
    const container = videoElement.value
    if (container) container.scrollTop = curIndex.value * container.clientHeight - offsetY.value
}, 5)

function startDrag(e) {
    if (loading.value || !videoInfoList.value.length) return
    e.preventDefault()
    isDragging.value = true
    currentY.value = (e.touches?.[0] ?? e).clientY
}

function moveDrag(e) {
    if (!isDragging.value) return
    const y = (e.touches?.[0] ?? e).clientY
    offsetY.value += y - currentY.value
    currentY.value = y
    moveWithScroll()
}

function endDrag() {
    if (!isDragging.value) return
    isDragging.value = false
    moveWithScroll.cancel()
    if (offsetY.value > SWIPE_THRESHOLD) prev()
    else if (offsetY.value < -SWIPE_THRESHOLD) next()
    else scrollToCurrent()
    offsetY.value = 0
}

const handleWheel = debounce((e) => {
    if (e.deltaY > 0) next()
    if (e.deltaY < 0) prev()
}, 200)

const keyupHandle = (e) => {
    if (e.key === 'ArrowDown') next()
    if (e.key === 'ArrowUp') prev()
}

const addKeyAndWheelEvent = () => {
    // 添加键盘事件支持
    window.addEventListener('keyup', keyupHandle)
    window.addEventListener('wheel', handleWheel)
}

const removeKeyAndWheelEvent = () => {
    window.removeEventListener('keyup', keyupHandle)
    window.removeEventListener('wheel', handleWheel)
    handleWheel.cancel()
    moveWithScroll.cancel()
}

onMounted(() => {
    addKeyAndWheelEvent()
    loadPage()
})

onBeforeUnmount(() => {
    disposed = true
    removeKeyAndWheelEvent()
})

const handleOnEpisode = (open) => {
    if (open) removeKeyAndWheelEvent()
    else addKeyAndWheelEvent()
}
</script>

<template>
    <div
        ref="videoElement"
        class="video-container"
        @touchstart="startDrag"
        @touchmove="moveDrag"
        @touchend="endDrag"
        @touchcancel="endDrag"
        @mousedown="startDrag"
        @mousemove="moveDrag"
        @mouseup="endDrag"
        @mouseleave="endDrag"
    >
        <div v-if="loadMessage" class="load-message" role="status" @touchstart.stop @touchend.stop>
            <p>{{ loadMessage }}</p>
            <button type="button" @click="retry">重新加载</button>
        </div>
        <LoadingPage v-else-if="!videoInfoList.length" class="loading-page" />
        <div v-else-if="loading" class="loading-more" role="status">正在加载下一页…</div>

        <PlayBar
            @onEpisode="handleOnEpisode"
            @restart="retry"
            class="play"
            v-for="(video, index) in videoInfoList"
            :key="`${pageNumber}-${index}`"
            :eid="video.eid"
            :episode="video.episode"
            :episode_total="video.episode_total"
            :img="video.img"
            :is_vip="video.is_vip"
            :title="video.title"
            :url="video.url"
            :url2="video.url2"
            :vid="video.vid"
            :Playing="index == curIndex"
        ></PlayBar>
    </div>
</template>

<style scoped lang="scss">
.video-container {
    height: 100vh;
    overflow: hidden;
    position: relative;

    .play {
        height: calc(100vh);
        overflow: hidden;
    }

    .loading-page {
        position: absolute;
        z-index: 15;
        height: 100%;
        width: 100%;
    }

    .load-message {
        height: 100%;
        display: grid;
        justify-items: center;
        align-content: center;
        gap: 16px;
        color: $text-color-1;

        button {
            padding: 10px 22px;
            border: 0;
            border-radius: 6px;
            background: $primary-color;
            color: $text-color-1;
            cursor: pointer;
        }
    }

    .loading-more {
        position: fixed;
        bottom: calc($tab-bar-height + 16px);
        width: 100%;
        max-width: 500px;
        text-align: center;
        color: $text-color-1;
        z-index: 15;
    }
}
</style>
