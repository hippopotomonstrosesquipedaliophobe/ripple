/**
 * @module @vvi/ripple/type
 * @file type.ts
 * @description _
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-17 11:34
 * @version 2.0.0
 * @lastModified 2026-12-17 11:36
 */

import type { DrawImageKind } from '../types';

export type BackgroundInfo = {
  /** 样式尺寸宽 */
  styleWidth: number;
  /** 样式尺寸高 */
  styleHeight: number;
  /** 像素尺寸宽 */
  pixelWidth: number;
  /** 像素尺寸高 */
  pixelHeight: number;
  /** 设备的像素比 */
  dpr: number;
};

/** 原始信息单项 */
export type OriginCirclePoint = {
  /** 子元素（子元素的色值靠该值提供） */
  child: [number, number][];
  /**  是否在圆中 */
  inCircle: 0 | 1;
  /** 自身 x 轴坐标  */
  x: number;
  /** 自身 y 轴坐标 */
  y: number;
};
/** 原始信息 */
export type OriginCircleData = OriginCirclePoint[];

/**
 * ## 绘制图像 （内部使用）
 */
export type DrawImage = {
  /**  资源  */
  resource: HTMLCanvasElement | HTMLImageElement;
  /**  类型  */
  kind: DrawImageKind | 'mix';
  /**  标识  */
  tag: string;
  /** 像素宽度 */
  pixelWidth: number;
  /**  像素高度 */
  pixelHeight: number;
  /**  样式宽度 */
  styleWidth: number;
  /**  样式高度 */
  styleHeight: number;
  /** 当前是否是暗黑主题模式 */
  isDark: boolean;
  /** 当前渲染使用分辨率 */
  dpr: number;
};
