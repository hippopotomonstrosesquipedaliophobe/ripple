/**
 * @module @vvi/ripple/utils/offscreen-canvas
 * @file offscreen-canvas.ts
 * @description 离屏 canvas 生成：纯函数，无 this、无状态、无外部副作用
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-13 21:59
 * @version 2.0.0
 * @lastModified 2026-12-22 16:28
 */

import { isNull } from '@vvi/is';
import { dog } from '../utils/dog';
import type { BackgroundInfo } from './type';

/** 纯色画布参数 */
export interface SolidColorCanvasParams extends BackgroundInfo {
  /** 填充色 */
  color: string;
}

/** 圆点平铺画布参数 */
export interface CirclePatternCanvasParams {
  /** 圆点像素图 */
  image: ImageData;
  /** 圆点直径 */
  diameter: number;
  /** 物理像素宽 */
  pixelWidth: number;
  /** 物理像素高 */
  pixelHeight: number;
}

/**
 * ## 生成纯色画布
 *
 * 按物理像素设定画布尺寸，再按 CSS 样式尺寸 + dpr 填充。
 * 无法取得 2d 上下文时返回 `null`，由调用方决定降级策略。
 */
export function createSolidColorCanvas(
  params: SolidColorCanvasParams,
): HTMLCanvasElement | null {
  const { color, dpr, pixelWidth, pixelHeight, styleWidth, styleHeight } =
    params;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (isNull(ctx)) return null;

  canvas.width = pixelWidth;
  canvas.height = pixelHeight;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, styleWidth, styleHeight);
  ctx.beginPath();
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, styleWidth, styleHeight);
  ctx.fill();
  return canvas;
}

/**
 * ## 通过颜色生成一个离屏渲染的 canvas
 *
 * @param drawColor
 */
export function createCanvasByColor(
  drawColor: string,
  backgroundInfo: BackgroundInfo,
): null | HTMLCanvasElement {
  const canvas = createSolidColorCanvas({
    ...backgroundInfo,
    color: drawColor,
  });
  if (isNull(canvas) && dun) {
    dog('当前未获取到画布的执行上下文');
    dog.type = true;
  }
  return canvas;
}
