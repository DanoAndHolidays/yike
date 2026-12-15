// interface MemoryConfig {}
import type { MemoryConfig } from './base'
import { WorkingMemory } from './types/working'

export class MemoryManager {
    config?: MemoryConfig
    userID: string = 'default'
    enableWorking: boolean = true
    enableEpisodic: boolean = false
    enableSemantic: boolean = false
    enablePerceptual: boolean = false
    memoryTypes: Record<string, any> = {}
    workingMemory?: WorkingMemory
    private lastMemoryId = 0

    constructor(
        config: MemoryConfig,
        userID: string,
        enableWorking: boolean,
        enableEpisodic?: boolean,
        enableSemantic?: boolean,
        enablePerceptual?: boolean,
    ) {
        this.config = config
        this.userID = userID
        this.enableWorking = enableWorking

        // TODO
        // this.store = MemoryStore(this.config)

        if (enableWorking) this.workingMemory = new WorkingMemory(this.config)
    }

    addMemory(
        content: string,
        memoryType: string,
        importance: number,
        metadata: Record<string, any>,
    ) {
        if (memoryType !== 'working' || !this.enableWorking || !this.workingMemory) return null
        if (typeof content !== 'string' || !content.trim()) return null
        if (!Number.isFinite(importance) || importance < 0 || importance > 1) return null

        // 同一毫秒的写入也要有唯一 ID，过期时间仍按真实写入时间计算。
        const timestamp = Date.now()
        this.lastMemoryId = Math.max(timestamp, this.lastMemoryId + 1)
        return this.workingMemory.add({
            id: `wm-${this.lastMemoryId}`,
            content,
            importance,
            timestamp,
            memoryType,
            metadata,
        })
    }
}
