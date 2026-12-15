import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getAllEpisode, getRandom, getVideoAddress } from '@/apis/play'
import createVideoQueue from '../handleVideo'

vi.mock('@/apis/play', () => ({
    getAllEpisode: vi.fn(),
    getRandom: vi.fn(),
    getVideoAddress: vi.fn(),
}))

const episodes = (...ids) => ({ data: { data: { data: ids.map((eid) => ({ eid })) } } })
const ids = (page) => page.map(({ eid }) => eid)

describe('播放队列', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        getVideoAddress.mockImplementation(async (eid) => ({ data: { data: { url: '/' + eid } } }))
    })

    it('按接口顺序从指定集开始，尾页不足五集也能播放', async () => {
        const response = episodes(99, 8, 2, 5, 3, 4, 1, 6)
        getAllEpisode.mockResolvedValue(response)
        const next = createVideoQueue('20', '8')
        expect(ids(await next())).toEqual([8, 2, 5, 3, 4])
        expect(ids(await next())).toEqual([1, 6])
        expect(await next()).toEqual([])
        expect(response).toEqual(episodes(99, 8, 2, 5, 3, 4, 1, 6))
        expect(getAllEpisode).toHaveBeenCalledTimes(1)
    })

    it('恰好五集时不从头循环', async () => {
        getAllEpisode.mockImplementation(async () => episodes(1, 2, 3, 4, 5))
        const next = createVideoQueue('2', '1')
        expect(await next()).toHaveLength(5)
        expect(await next()).toEqual([])
        expect(getVideoAddress).toHaveBeenCalledTimes(5)
    })

    it('直接选择最后一集只请求该集的地址', async () => {
        getAllEpisode.mockResolvedValue(episodes(1, 2))
        const next = createVideoQueue('3', '2')
        expect(await next()).toEqual([{ eid: 2, url2: '/2' }])
        expect(getVideoAddress).toHaveBeenCalledTimes(1)
    })

    it('目标集不存在时不跳到其他集', async () => {
        getAllEpisode.mockResolvedValue(episodes(1, 5))
        expect(await createVideoQueue('4', '3')()).toEqual([])
        expect(getVideoAddress).not.toHaveBeenCalled()
    })

    it('随机列表支持空结果、短页和刷新', async () => {
        getRandom.mockResolvedValueOnce(episodes()).mockResolvedValueOnce(episodes(1, 2))
        const next = createVideoQueue()
        expect(await next()).toEqual([])
        expect(ids(await next())).toEqual([2, 1])
        expect(getRandom).toHaveBeenCalledTimes(2)
    })

    it('各次播放独立保存剩余剧集', async () => {
        getAllEpisode.mockImplementation(async () => episodes(1, 2, 3, 4, 5, 6))
        const first = createVideoQueue('5', '1')
        const second = createVideoQueue('5', '1')
        expect(ids(await first())).toEqual([1, 2, 3, 4, 5])
        expect(ids(await second())).toEqual([1, 2, 3, 4, 5])
        expect(ids(await first())).toEqual([6])
    })

    it('请求播放地址失败后可以重试同一页', async () => {
        getAllEpisode.mockResolvedValue(episodes(1, 2))
        getVideoAddress.mockRejectedValueOnce(new Error('请求失败'))
        const next = createVideoQueue('6', '1')
        await expect(next()).rejects.toThrow('请求失败')
        expect(ids(await next())).toEqual([1, 2])
    })

    it('播放地址为空时拒绝本页并保留重试位置', async () => {
        getAllEpisode.mockResolvedValue(episodes(1))
        getVideoAddress.mockResolvedValueOnce({ data: { data: { url: '' } } })
        const next = createVideoQueue('7', '1')
        await expect(next()).rejects.toThrow()
        expect(ids(await next())).toEqual([1])
    })
})
