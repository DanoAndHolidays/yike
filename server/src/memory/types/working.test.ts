import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { WorkingMemory } from './working'

function item(content: string, timestamp = Date.now()) {
    return { id: content, content, timestamp, importance: 0.5 }
}

describe('WorkingMemory', () => {
    let memory: WorkingMemory

    beforeEach(() => {
        vi.useFakeTimers()
        memory = new WorkingMemory({ maxCapicity: 2, maxAgeMinutes: 1 })
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    test('容量满时依次淘汰最早加入的记忆', () => {
        for (const id of ['a', 'b', 'c', 'd']) memory.add(item(id))
        expect(memory.memories.map(({ id }) => id)).toEqual(['c', 'd'])
    })

    test('恰好过期时清除旧记忆，保留未过期的记忆', () => {
        memory.add(item('旧消息'))
        vi.advanceTimersByTime(59_999)
        memory.add(item('新消息'))
        expect(memory.retrieve('消息', 2)).toHaveLength(2)
        vi.advanceTimersByTime(1)
        expect(memory.retrieve('消息', 2).map(({ id }) => id)).toEqual(['新消息'])
    })

    test('拒绝已经过期的写入，避免挤掉有效记忆', () => {
        memory.add(item('a'))
        memory.add(item('b'))
        expect(() => memory.add(item('old', Date.now() - 60_000))).toThrow(RangeError)
        expect(memory.memories.map(({ id }) => id)).toEqual(['a', 'b'])
    })

    test('无效的过期时长不能导致静默丢失记忆', () => {
        memory.add(item('a'))
        memory.maxAgeMinutes = NaN
        expect(() => memory.add(item('b'))).toThrow(RangeError)
        expect(memory.memories.map(({ id }) => id)).toEqual(['a'])
    })

    test('忽略首尾空白，空白查询不匹配任何记忆', () => {
        memory.add(item('Vue 3'))
        memory.add(item('React'))
        expect(memory.retrieve('  vue\t', 2).map(({ id }) => id)).toEqual(['Vue 3'])
        expect(memory.retrieve('   ', 2)).toEqual([])
    })

    test('负数上限不应返回结果', () => {
        memory.add(item('消息1'))
        memory.add(item('消息2'))
        expect(memory.retrieve('消息', -1)).toEqual([])
    })
})
