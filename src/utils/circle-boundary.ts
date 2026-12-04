/**
 * @module @vvi/ripple/circle-boundary
 * @file circle-boundary.ts
 * @description 中点圆计算法
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-02 10:39
 * @version 2.0.0
 * @lastModified 2026-12-04 20:59
 */

import type { OriginCircleData } from '../types';

/**
 * ## 给定半径，计算出圆的边界
 * 计算是以圆心为原点，x 轴为正方向，y 轴为正方向的圆形轮廓位置
 * @param radius - 半径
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
 * ## 是否在圆内
 *
 * @param radius - 半径
 * @returns - 返回的点为 (x, y) 的形式
 */
export function insideCircle(radius: number): OriginCircleData {
  const points = circleBoundary(radius).filter(([x, y]) => x <= y); // 原始边界
  const diameter: number = radius * 2;
  const _d = diameter - 1;
  const _r = radius - 1;
  /** 使用圆边界点矩阵 */
  let usePoint: [number, number][] = points.map(([x, y]) => [_r - x, _r - y]);
  usePoint = usePoint.concat(
    usePoint
      .reduce(
        (
          previousValue: {
            current: number;
            list: [number, number][];
          },
          [x, y],
        ) => {
          if (y === previousValue.current || x == y) {
            return previousValue;
          }
          previousValue.list.push([x, y]);
          previousValue.current = y;
          return previousValue;
        },
        { current: -1, list: [] },
      )
      .list.toReversed()
      .map(([x, y]) => [y, x]),
  );
  const result: OriginCircleData = [];
  console.log(usePoint);
  // 写 1/8 圆
  for (const [x, minY] of usePoint) {
    for (let y = 0; y < radius; y++) {
      if (y <= x) {
        result.push({
          inCircle: Number(y >= minY) as 0 | 1,
          child:
            /** （伪）圆心值 */
            minY == _r
              ? []
              : /** 斜线边界 */
                x == y
                ? [
                    [_d - y, y],
                    [_d - y, _d - y],
                    [y, _d - y],
                  ]
                : /** 中折线 */
                  x == _r
                  ? [
                      [_d - y, _r],
                      [_r, _d - y],
                      [y, _r],
                    ]
                  : [
                      [_d - x, y],
                      [_d - y, x],
                      [_d - y, _d - x],
                      [_d - x, _d - y],
                      [x, _d - y],
                      [y, _d - x],
                      [y, x],
                    ],
          x,
          y,
        });
      }
    }
  }

  console.log(result);

  return result;
}
