import { getAllEpisode, getRandom, getVideoAddress } from '@/apis/play'

const PAGE_SIZE = 5

async function withVideoAddress(episode) {
    const response = await getVideoAddress(episode.eid)
    const url = response.data.data.url
    if (typeof url !== 'string' || !url.trim()) throw new Error('缺少播放地址')
    return { ...episode, url2: url }
}

// 每个播放器独立消费队列。追剧模式的空数组表示已经播完，不能再次从第一集加载。
export default function createVideoQueue(vid, eid) {
    const isSeries = Boolean(vid && eid)
    let remaining

    return async function nextPage() {
        if (isSeries && !remaining) {
            const response = await getAllEpisode(vid, 1, 1000)
            const episodes = response.data.data.data
            const start = episodes.findIndex((episode) => String(episode.eid) === String(eid))
            remaining = start === -1 ? [] : episodes.slice(start)
        } else if (!isSeries && !remaining?.length) {
            const response = await getRandom()
            remaining = [...response.data.data.data].reverse()
        }

        // 整页的播放地址都可用后才消费该页，失败时可原地重试。
        const page = await Promise.all(remaining.slice(0, PAGE_SIZE).map(withVideoAddress))
        remaining = remaining.slice(PAGE_SIZE)
        return page
    }
}
