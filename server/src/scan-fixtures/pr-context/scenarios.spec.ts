import { describe, expect, it } from "vitest";

import { scenarios } from "./scenarios";

for (const scenario of scenarios) {
  describe(scenario.scenarioId, () => {
    /**
     * @summary 正常输入完成筛选、排序、分页及汇总。
     * @given 四条样本记录，分数相同的记录具有不同标识。
     * @when 执行查询并取第一页。
     * @then 稳定排序且分页总数与汇总相同，原数组不变。
     */
    it("完成查询并保留输入", () => {
      const before = JSON.stringify(scenario.sample);
      const result = scenario.execute();
      expect(result.page.total).toBe(4);
      expect(result.page.items).toHaveLength(2);
      expect(result.page.items[0]?.id.endsWith("-02")).toBe(true);
      expect(result.page.items[1]?.id.endsWith("-03")).toBe(true);
      expect(result.summary.count).toBe(4);
      expect(result.summary.duration).toBe(300);
      expect(result.summary.average).toBe(3.5);
      expect(result.page.hasMore).toBe(true);
      expect(JSON.stringify(scenario.sample)).toBe(before);
    });

    /**
     * @summary 后续页与筛选结果使用相同总数。
     * @given 按标签筛选后剩三条记录。
     * @when 从第三条开始读取一条。
     * @then 只返回尾项且明确没有下一页。
     */
    it("筛选后正确读取末页", () => {
      const result = scenario.execute(scenario.sample, { tag: "a" }, 2, 1);
      expect(result.page.total).toBe(3);
      expect(result.summary.count).toBe(3);
      expect(result.page.items[0]?.id.endsWith("-04")).toBe(true);
      expect(result.page.hasMore).toBe(false);
    });

    /**
     * @summary 空集合与无匹配结果不产生无效平均值。
     * @given 空输入或不存在的查询文本。
     * @when 执行完整查询链路。
     * @then 当前页为空、数量为零且平均值为零。
     */
    it("安全处理空结果", () => {
      expect(scenario.execute([]).summary.average).toBe(0);
      const result = scenario.execute(scenario.sample, { text: "missing" });
      expect(result.page.items).toEqual([]);
      expect(result.summary.count).toBe(0);
      expect(result.summary.average).toBe(0);
    });

    /**
     * @summary 非法记录和查询条件会明确失败。
     * @given 缺少标识、无限分数、负时长或非法分数边界。
     * @when 规范化或筛选样本。
     * @then 各分支抛出错误，不伪造空结果。
     */
    it("拒绝非法记录与条件", () => {
      expect(() => scenario.normalize([{ id: " " }])).toThrow("id is required");
      expect(() => scenario.normalize([{ id: "a", score: Infinity }])).toThrow(RangeError);
      expect(() => scenario.normalize([{ id: "a", duration: -1 }])).toThrow(RangeError);
      expect(() => scenario.filter(scenario.sample, { minimum: NaN })).toThrow(RangeError);
    });

    /**
     * @summary 非法分页参数不进入切片逻辑。
     * @given 负数偏移、非整数偏移、零页大小或超大页大小。
     * @when 执行分页。
     * @then 抛出对应 RangeError。
     */
    it("拒绝非法分页参数", () => {
      expect(() => scenario.page([], -1, 2)).toThrow(RangeError);
      expect(() => scenario.page([], 0.5, 2)).toThrow(RangeError);
      expect(() => scenario.page([], 0, 0)).toThrow(RangeError);
      expect(() => scenario.page([], 0, 101)).toThrow(RangeError);
    });
  });
}
