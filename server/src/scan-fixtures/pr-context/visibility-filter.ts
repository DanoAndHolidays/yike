/**
 * @summary visibility-filter 的隔离扫描样本。
 * @description 仅用于大 PR 上下文测试，不由应用入口加载。
 */
export const scenarioId = "visibility-filter";

export type Entry = {
  id: string;
  title: string;
  score: number;
  duration: number;
  visible: boolean;
  tags: readonly string[];
};

export type Query = {
  text?: string;
  tag?: string;
  minimum?: number;
};

export type Page = {
  items: Entry[];
  total: number;
  offset: number;
  limit: number;
  hasMore: boolean;
};

export type Summary = {
  count: number;
  duration: number;
  average: number;
  visible: number;
  tags: string[];
};

export const sample: readonly Entry[] = [
  { id: "20-01", title: "Alpha", score: 3, duration: 120, visible: true, tags: ["a"] },
  { id: "20-02", title: "Beta", score: 5, duration: 90, visible: true, tags: ["b"] },
  { id: "20-03", title: "Gamma", score: 5, duration: 60, visible: false, tags: ["a"] },
  { id: "20-04", title: "Delta", score: 1, duration: 30, visible: true, tags: ["a", "b"] },
];

/**
 * 规范化样本输入，不修改调用方对象。
 * @param rows 待规范化的完整或部分记录。
 * @returns 独立记录数组；空标识或非法数字时抛错。
 */
export function normalize(rows: readonly Partial<Entry>[]): Entry[] {
  return rows.map((row) => {
    const id = row.id?.trim();
    const title = row.title?.trim() ?? "";
    const score = row.score ?? 0;
    const duration = row.duration ?? 0;
    if (!id) {
      throw new Error("Entry id is required");
    }
    if (!Number.isFinite(score)) {
      throw new RangeError("Score must be finite");
    }
    if (!Number.isFinite(duration) || duration < 0) {
      throw new RangeError("Duration must be nonnegative");
    }
    return {
      id,
      title,
      score,
      duration,
      visible: row.visible ?? false,
      tags: [...new Set(row.tags ?? [])].sort(),
    };
  });
}

/**
 * 按明确条件筛选记录。
 * @param rows 原始记录。
 * @param query 文本、标签及最低分数。
 * @returns 匹配记录的新数组；非法分数边界时抛错。
 */
export function filter(rows: readonly Entry[], query: Query = {}): Entry[] {
  const text = query.text?.trim().toLowerCase() ?? "";
  const minimum = query.minimum;
  if (minimum !== undefined && !Number.isFinite(minimum)) {
    throw new RangeError("Minimum must be finite");
  }
  return rows.filter((row) => {
    const textMatches = !text || row.title.toLowerCase().includes(text);
    const tagMatches = !query.tag || row.tags.includes(query.tag);
    const scoreMatches = minimum === undefined || row.score >= minimum;
    return textMatches && tagMatches && scoreMatches;
  });
}

/**
 * 以分数和唯一标识稳定排序。
 * @param rows 原始记录，排序过程不得修改它。
 * @returns 排序副本；分数相同时按标识升序排列。
 */
export function rank(rows: readonly Entry[]): Entry[] {
  return [...rows].sort((left, right) => {
    const difference = right.score - left.score;
    if (difference !== 0) {
      return difference;
    }
    return left.id.localeCompare(right.id);
  });
}

/**
 * 读取有上限的结果页。
 * @param rows 已完成筛选及排序的记录。
 * @param offset 非负整数偏移量。
 * @param limit 一到一百之间的整数页大小。
 * @returns 当前页与总数；非法分页参数时抛错。
 */
export function page(rows: readonly Entry[], offset = 0, limit = 2): Page {
  if (!Number.isInteger(offset) || offset < 0) {
    throw new RangeError("Offset must be nonnegative");
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new RangeError("Limit must be between 1 and 100");
  }
  const items = rows.slice(offset, offset + limit);
  return {
    items,
    total: rows.length,
    offset,
    limit,
    hasMore: offset + items.length < rows.length,
  };
}

/**
 * 汇总当前记录集合。
 * @param rows 需要汇总的记录，不会被修改。
 * @returns 数量、总时长、平均分和去重标签；空集合平均分为零。
 */
export function summarize(rows: readonly Entry[]): Summary {
  const duration = rows.reduce((sum, row) => sum + row.duration, 0);
  const score = rows.reduce((sum, row) => sum + row.score, 0);
  const tags = rows.flatMap((row) => [...row.tags]);
  return {
    count: rows.length,
    duration,
    average: rows.length === 0 ? 0 : score / rows.length,
    visible: rows.filter((row) => row.visible).length,
    tags: [...new Set(tags)].sort(),
  };
}

/**
 * 执行完整的样本查询链路。
 * @param rows 待规范化的输入记录。
 * @param query 可选筛选条件。
 * @param offset 页起点。
 * @param limit 页大小。
 * @returns 同一筛选集合对应的分页结果与汇总。
 */
export function execute(
  rows: readonly Partial<Entry>[] = sample,
  query: Query = {},
  offset = 0,
  limit = 2,
): { page: Page; summary: Summary } {
  const normalized = normalize(rows);
  const filtered = filter(normalized, query);
  const sorted = rank(filtered);
  return {
    page: page(sorted, offset, limit),
    summary: summarize(filtered),
  };
}
