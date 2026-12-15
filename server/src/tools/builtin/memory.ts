import { Tool } from '../base'
import type { ToolParameter } from '../base'
import type { MemoryConfig } from '../../memory/base'
import type { WorkingMemory } from '../../memory/types/working'
import { MemoryManager } from '../../memory/manager'

// 记忆操作类型定义
interface AddMemoryOptions {
    content?: string
    memoryType?: string
    importance?: number
    filePath?: string | null
    modality?: string | null
    [key: string]: any
}

export class MemoryTool extends Tool {
    userId: string = 'default'
    // memoryConfig: MemoryConfig
    memoryTypes: string[] = []
    workspace: string
    currentSessionId: Date
    meomryConfig: MemoryConfig | null = null
    memoryManager: MemoryManager
    constructor(workspace: string) {
        super('memoryTool', '记忆工具 - 可以存储和检索对话历史、知识和经验')
        this.workspace = workspace
        this.currentSessionId = new Date()

        // 提供默认配置
        this.meomryConfig = {
            maxCapicity: 50,
            maxAgeMinutes: 60,
        }

        this.memoryManager = new MemoryManager(this.meomryConfig as any, this.userId, true)
    }

    /**
     * 执行记忆操作

    支持的操作：
    - add: 添加工作记忆（working）
    - search: 按 query 搜索工作记忆，limit 默认 5 条
    - summary: 统计有效工作记忆并预览最近 3 条

    暂未实现⬇️

    - stats: 获取统计信息
    - update: 更新记忆
    - remove: 删除记忆
    - forget: 遗忘记忆（多种策略）
    - consolidate: 整合记忆（短期→长期）
    - clear_all: 清空所有记忆
     * @param action 操作
     * @param options 操作的参数
     * @returns
     */
    execute(action: string, options: Record<string, any> = {}): string {
        if (action === 'add') return this.addMemory(options)
        if (action !== 'search' && action !== 'summary') {
            return `memoryTool: 当前action ${action}，没有匹配的操作`
        }

        const { workingMemory, enableWorking } = this.memoryManager
        if (!enableWorking || !workingMemory) return '工作记忆未启用'
        if (options.memoryType !== undefined && options.memoryType !== 'working') {
            return '仅支持工作记忆'
        }
        try {
            return action === 'search'
                ? this.searchMemory(workingMemory, options)
                : this.summaryMemory(workingMemory)
        } catch {
            return '工作记忆读取失败'
        }
    }

    private addMemory({
        content,
        memoryType = 'working',
        importance = 0.5,
        filePath = null,
        modality = null,
        ...metadata
    }: AddMemoryOptions): string {
        try {
            const memoryId = this.memoryManager.addMemory(
                content ?? '',
                memoryType,
                importance,
                metadata,
            )

            return memoryId ? '✅ 记忆已添加' + memoryId : '❌记忆添加失败'
        } catch {
            return '❌记忆添加失败'
        }
    }

    private searchMemory(memory: WorkingMemory, options: Record<string, any>): string {
        const { query, limit = 5 } = options
        if (typeof query !== 'string' || !query.trim()) return '请输入搜索关键词'
        if (!Number.isInteger(limit) || limit < 1) return '搜索数量上限必须为正整数'

        const matches = memory.retrieve(query, limit)
        if (!matches.length) return '未找到匹配的工作记忆'
        const results = matches.map(({ id, content }) => `[${id}] ${content}`)
        return [`找到 ${matches.length} 条工作记忆`, ...results].join('\n')
    }

    private summaryMemory(memory: WorkingMemory): string {
        const active = memory.getActiveMemories()
        if (!active.length) return '暂无工作记忆（0 条）'

        const recent = active.slice(-3).map(({ content }) => {
            const text = content.trim().replace(/\s+/g, ' ')
            return text.replace(/^(.{60}).+$/u, '$1…')
        })
        return [`共有 ${active.length} 条工作记忆`, ...recent].join('\n')
    }

    /**
     * 暂时不用
     * @param parameters
     * @returns
     */
    run(parameters: Record<string, any>): string {
        return ''
    }

    getParameters(): ToolParameter[] {
        return '' as unknown as ToolParameter[]
    }
}
