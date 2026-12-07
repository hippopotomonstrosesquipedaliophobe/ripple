/**
 * @module @vvi/ripple/circle-boundary
 * @file circle-boundary.ts
 * @description 中点圆计算法
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-02 10:39
 * @version 2.0.0
 * @lastModified 2026-12-07 12:23
 */

import type { OriginCircleData } from '../types';

/**
 * ## 给定半径，计算出圆的边界
 * 计算是以圆心为原点，x 轴为正方向，y 轴为正方向的圆形轮廓位置
 * @param radius - 半径
 *
 * ## 实验证明使用该方法在计算时还没有浮点计算来的快
 */
export function circleBoundary(radius: number): [number, number][] {
  /** 数组对 */
  const points: [number, number][] = [];
  /** 横坐标 */
  let x = 0,
    /** 纵坐标 */
    y = radius - 1;
  /** 决策参数 */
  let d = 3 - 2 * radius;
  points.push([x, y]); // 添加边界
  while (x < y) {
    x++;
    if (d > 0) {
      y--;
      d = d + 4 * (x - y) + 10;
    } else {
      d = d + 4 * x + 6;
    }
    points.push([x, y]);
  }
  return points;
}

/**
 * ## 计算边界
 *
 * 使用 `Math.sqrt` 计算边界
 *
 * （实际测试发现，直接让 x 跑到头，比使用一堆方法折叠强多了）
 */
export function calculateBoundary(radius: number): [number, number][] {
  /** 半径的平方 */
  const square = radius * radius;
  const points: [number, number][] = [];
  for (let x = 0; x <= radius; x++)
    points.push([radius - x, radius - Math.sqrt(square - x * x)]);
  return points;
}

/**
 * ## 是否在圆内
 *
 * @param radius - 半径
 * @returns - 返回的点为 (x, y) 的形式
 */
export function insideCircle(radius: number): OriginCircleData {
  const points = calculateBoundary(radius);
  const diameter: number = radius * 2;

  const result: OriginCircleData = [];
  // 写 1/8 圆
  for (const [x, minY] of points) {
    for (let y = 0; y <= radius; y++) {
      if (y <= x)
        result.push({
          inCircle: +(y >= minY) as 0 | 1,
          child:
            /** 中竖线 */
            x == radius
              ? y == radius
                ? [] // 圆心点
                : [
                    [diameter - y, radius],
                    [radius, diameter - y],
                    [y, radius],
                  ] // 上竖线
              : x == y // 斜线
                ? x == 0
                  ? [
                      [diameter, 0],
                      [0, diameter],
                      [diameter, diameter],
                    ] // 顶点
                  : [
                      [diameter - x, y],
                      [diameter - x, diameter - y],
                      [x, diameter - y],
                    ] // 三条线
                : [
                    [diameter - x, y],
                    [diameter - y, x],
                    [diameter - y, diameter - x],
                    [diameter - x, diameter - y],
                    [x, diameter - y],
                    [y, diameter - x],
                    [y, x],
                  ],
          x,
          y,
        });
    }
  }

  return result;
}
