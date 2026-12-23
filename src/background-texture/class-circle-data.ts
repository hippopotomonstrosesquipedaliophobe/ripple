/**
 * @module @vvi/ripple/class-circle-data
 * @file class-circle-data.ts
 * @description _
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-02 08:49
 * @version 2.0.0
 * @lastModified 2026-12-22 13:13
 */

import { getRandomInt } from '@vvi/utils';
import type { P } from '../class-performance';
import type { RenderData } from '../class-render-data';
import type { PixelPoint } from '../types';
import { defaultGridSize } from '../utils/data-default';
import { insideCircle } from './circle-boundary';
import type { OriginCircleData } from './type';

/**
 * ## 圆数据
 *
 * 每个实例中保持仅一份，优化算法
 */
export class CircleData {
  /** 逻辑直径 */
  logicDiameter: number;
  /** 逻辑半径 */
  logicRadius: number;
  /** 数组长 */
  arrayLength: number;
  /**
   * ## 直径
   *
   * 根据实际的像素比计算的结果，而且，即便是在 dpr 为 1 的设备上， `diameter` 值也比 `logicDiameter` 大 1
   */
  diameter: number = 0;

  /** 像素点数据 */
  circleData: OriginCircleData;
  image: ImageData;
  /** 设置开始边界 */
  private colorStart: number;
  /** 设置结束边界 */
  private colorEnd: number;
  /** 设置最低透明度 */
  private opacityStart: [number, number];
  /** 设置最高透明度 */
  private opacityEnd: [number, number];

  /** 默认背景的计数器 */
  private count: number = 0;

  /** 4 倍 dpr */
  private dpr4: number = 0;
  /** 行像素点  */
  private rowPixels: number = 0;
  /** dpr 与像素点色值 */
  /**
   * 圆数据
   */
  constructor(
    private renderData: RenderData,
    private p: P,
  ) {
    if (dun) {
      this.p.tag();
    }
    this.logicDiameter = this.generateLogicDiameter();
    this.logicRadius = this.logicDiameter / 2;
    this.arrayLength = this.logicDiameter + 1;
    this.withDpr();
    this.image = new ImageData(this.diameter, this.diameter);
    this.colorStart = this.setColorStart();
    this.colorEnd = this.setColorEnd();
    this.opacityStart = this.setOpacityStart();
    this.opacityEnd = this.setOpacityEnd();
    this.circleData = insideCircle(this.logicRadius);
    if (dun) {
      this.p.tag('初始化一个圆');
    }
  }

  /**
   * ## 构建逻辑直径
   */
  private generateLogicDiameter() {
    let _v = defaultGridSize;
    _v = Math.floor(_v);
    return _v & 1 ? _v + 1 : _v;
  }

  /**
   * ## 构建直径
   */
  private generateDiameter() {
    return Math.floor(this.arrayLength * this.renderData.dpr);
  }

  /**
   * ## 设置设置开始边界
   */
  private setColorStart() {
    return this.renderData.isDark ? 10 : 255;
  }
  /**
   * ## 设置颜色结束边界
   */
  private setColorEnd() {
    return this.renderData.isDark ? 25 : 180;
  }
  /**
   * ## 设置透明度开始边界
   */
  private setOpacityStart(): [number, number] {
    return this.renderData.isDark ? [160, 160] : [180, 120];
  }
  /**
   * ## 设置透明度结束边界
   */
  private setOpacityEnd(): [number, number] {
    return this.renderData.isDark ? [250, 230] : [240, 160];
  }

  /**
   * ## 设置 dpr 与像素点色值
   */
  private setDpr4() {
    return 4 * this.renderData.dpr;
  }

  /**
   * ## 设置行像素点位
   */
  private setRowPixels() {
    return this.arrayLength * this.dpr4;
  }

  /**
   * ## 与 dpr 相关的
   */
  private withDpr() {
    this.diameter = this.generateDiameter();
    this.dpr4 = this.setDpr4();
    this.rowPixels = this.setRowPixels();
  }

  /**
   * ## 单像素点单色色值
   */
  colorValue() {
    return getRandomInt(this.colorEnd, this.colorStart);
  }
  /**
   * ## 单像素点透明度
   * @param inCircle - 0 在圆外，1 代表在圆内
   */
  opacityValue(inCircle: number) {
    return getRandomInt(this.opacityEnd[inCircle], this.opacityStart[inCircle]);
  }

  /**
   * ## 设置像素点的具体值
   */
  private setPixelValue({
    value,
    dpr,
    position,
    rowPixels,
  }: {
    /** 像素点具体值 */
    value: PixelPoint;
    /** 设备的像素比 */
    dpr: number;
    /** 位置 */
    position: number;
    /** 当行物理像素点 */
    rowPixels: number;
  }) {
    const { r, g, b, a } = value;
    for (let y2 = 0; y2 < dpr; y2++) {
      for (let x2 = 0; x2 < dpr; x2++) {
        /** 具体像素点 */
        const pixelPoint = position + x2 * 4 + y2 * rowPixels;
        this.image.data[pixelPoint] = r;
        this.image.data[pixelPoint + 1] = g;
        this.image.data[pixelPoint + 2] = b;
        this.image.data[pixelPoint + 3] = a;
      }
    }
  }

  /**
   * ## 构建图像数据
   */
  buildImageData() {
    if (dun) {
      this.p.tag();
    }
    const dpr = this.renderData.dpr;
    /** 向右步进 */
    const stepRight = this.count % this.logicDiameter;
    /** 向下步进 */
    const stepDown = Math.floor((this.count % this.logicDiameter) / 2);

    this.count++;
    /** 整行色值长度 */
    const rowPixels = this.arrayLength * this.dpr4;
    /** 计算  */
    const computerPosition = (x: number, y: number) => {
      ((x += stepRight), (y += stepDown));
      // 我真他娘的是个天才，居然在这里使用 this.diameter 来做边界判断，这太离谱了
      while (x >= this.arrayLength) x -= this.arrayLength;
      while (y >= this.arrayLength) y -= this.arrayLength;
      return x * this.dpr4 + y * rowPixels * dpr; // 这里忘了 * dpr ，导致数据未能正确铺展
    };

    for (let i = 0, j = this.circleData.length; i < j; i++) {
      const item = this.circleData[i];
      const value = {
        r: this.colorValue(),
        g: this.colorValue(),
        b: this.colorValue(),
        a: this.opacityValue(item.inCircle),
      };
      this.setPixelValue({
        value,
        dpr,
        position: computerPosition(item.x, item.y),
        rowPixels,
      });
      for (let [x, y] of item.child) {
        this.setPixelValue({
          value,
          dpr,
          position: computerPosition(x, y),
          rowPixels,
        });
      }
    }

    if (dun) {
      this.p.tag('构建图像数据');
    }
  }

  /** 像素点变化 */
  dprChange() {
    this.withDpr();
    this.image = new ImageData(this.diameter, this.diameter);
  }
}
