import { describe, expect, it } from 'vitest'
import { sum } from './sum.js'

describe('sum', () => {
    it('adds two finite numbers', () => {
        expect(sum(1, 2)).toBe(3)
        expect(sum(-1, 1)).toBe(0)
    })

    it('rejects non-number input', () => {
        expect(() => sum('1', 2)).toThrow(TypeError)
    })

    it('rejects non-finite input', () => {
        expect(() => sum(Number.POSITIVE_INFINITY, 2)).toThrow(
            'sum expects finite numbers',
        )
    })
})
