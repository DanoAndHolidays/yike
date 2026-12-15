import { expect, test, describe, beforeEach, afterEach, vi } from 'vitest'
import { MemoryManager } from '../../memory/manager'
import { MemoryTool } from './memory'

describe('MemoryTool 工具', () => {
    let memoryTool: MemoryTool

    beforeEach(() => {
        memoryTool = new MemoryTool('./workspace')
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    test('MemoryTool 实例已创建', () => {
        expect(memoryTool).toBeDefined()
        expect(memoryTool.name).toBe('memoryTool')
    })

    test('add 操作可以添加记忆', () => {
        const result = memoryTool.execute('add', {
            content: '测试记忆内容',
            memoryType: 'working',
            importance: 0.7,
        })
        expect(result).toContain('记忆已添加')
    })

    test('add 操作返回正确的记忆ID', () => {
        const result = memoryTool.execute('add', {
            content: '测试记忆2',
            memoryType: 'working',
            importance: 0.5,
        })
        // 应该包含 wm- 时间戳格式的ID
        expect(result).toMatch(/wm-\d+/)
    })

    test('同一毫秒连续添加的记忆 ID 不重复，且在同一时间过期', () => {
        vi.useFakeTimers()
        const first = memoryTool.execute('add', { content: '消息1' })
        const second = memoryTool.execute('add', { content: '消息2' })
        expect(first).not.toBe(second)
        const memory = memoryTool.memoryManager.workingMemory!
        expect(memory.retrieve('消息', 2)).toHaveLength(2)
        vi.advanceTimersByTime(60 * 60 * 1000)
        expect(memory.retrieve('消息', 2)).toEqual([])
    })

    test.each([
        { content: '消息', memoryType: 'semantic' },
        { content: '  ' },
        { content: 42 },
        { content: '消息', importance: 1.1 },
        { content: '消息', importance: NaN },
    ])('无效的添加请求 %j 应返回失败且不写入', (options) => {
        expect(memoryTool.execute('add', options)).toContain('记忆添加失败')
        expect(memoryTool.memoryManager.workingMemory?.memories).toHaveLength(0)
    })

    test('未启用工作记忆时不返回虚假的记忆 ID', () => {
        const manager = new MemoryManager({ maxCapicity: 2, maxAgeMinutes: 1 }, 'test', false)
        expect(manager.addMemory('消息', 'working', 0.5, {})).toBeNull()
    })

    test('容量为零时不写入也不报告成功', () => {
        memoryTool.memoryManager.workingMemory!.maxCapicity = 0
        expect(memoryTool.execute('add', { content: '消息' })).toContain('记忆添加失败')
        expect(memoryTool.memoryManager.workingMemory?.memories).toHaveLength(0)
    })

    test('search 过滤不相关的记录，并按相关性限制结果数量', () => {
        memoryTool.execute('add', { content: 'Vue 笔记', importance: 0.2 })
        memoryTool.execute('add', { content: 'React 笔记' })
        memoryTool.execute('add', { content: 'Vue 入门', importance: 0.9 })
        const result = memoryTool.execute('search', { query: ' vue ' })
        expect(result).toContain('Vue 笔记')
        expect(result).toContain('Vue 入门')
        expect(result).not.toContain('React')
        const first = memoryTool.execute('search', { query: 'vue', limit: 1 })
        expect(first).toContain('Vue 入门')
        expect(first).not.toContain('Vue 笔记')
    })

    test('search 区分无效参数和没有匹配结果', () => {
        expect(memoryTool.execute('search', { query: '   ' })).toContain('关键词')
        expect(memoryTool.execute('search', { query: 42 })).toContain('关键词')
        expect(memoryTool.execute('search', { query: 'Vue', limit: 0 })).toContain('正整数')
        expect(memoryTool.execute('search', { query: 'Vue' })).toContain('未找到')
    })

    test.each(['summary', 'search'])('%s 只展示未过期的工作记忆', (action) => {
        vi.useFakeTimers()
        memoryTool.execute('add', { content: '旧消息' })
        vi.advanceTimersByTime(1)
        memoryTool.execute('add', { content: '新消息' })
        vi.advanceTimersByTime(60 * 60 * 1000 - 1)
        const result = memoryTool.execute(action, { query: '消息' })
        expect(result).toContain('新消息')
        expect(result).not.toContain('旧消息')
        expect(result).toContain('1 条')
    })

    test('summary 返回总数，并只预览最近三条记忆的简短内容', () => {
        expect(memoryTool.execute('summary', {})).toContain('暂无工作记忆')
        for (const content of ['最早', '第二条', '第三条', '长'.repeat(100) + '结尾']) {
            memoryTool.execute('add', { content })
        }
        const result = memoryTool.execute('summary', {})
        expect(result).toContain('4 条')
        expect(result).not.toContain('最早')
        expect(result).toContain('第二条')
        expect(result).toContain('第三条')
        expect(result).toContain('长')
        expect(result).not.toContain('结尾')
    })

    test('未知操作返回错误信息', () => {
        const result = memoryTool.execute('unknown', {})
        expect(result).toContain('没有匹配')
    })
})
