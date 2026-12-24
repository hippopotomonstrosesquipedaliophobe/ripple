/**
 * @module @vvi/ripple/class-build-default
 * @file class-default.ts
 * @description 设置默认的背景图像
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-16 14:35
 * @version 2.0.0
 * @lastModified 2026-12-24 23:01
 */

import { isNull } from '@vvi/is';
import { getRandomString } from '@vvi/utils';
import type { P } from '../class-performance';
import type { RenderData } from '../class-render-data';
import { dog } from '../utils/dog';
import { CircleData } from './class-circle-data';
import type { DrawImage } from './type';

/**
 * ## 构建默认的背景图像
 */
export class BuildDefault {
  /** 构建默认的使用的数据 */
  private circleData: CircleData;

  /** 构建的辅助离屏 canvas 1 */
  private c1: HTMLCanvasElement;
  /** 构建的辅助离屏 canvas 2 */
  private readonly c2: HTMLCanvasElement[] = [];
  /** 当前使用的离屏渲染值  */
  private c2i: 0 | 1 = 0;
  /**
   *
   */
  constructor(
    private renderData: RenderData,
    private p: P,
  ) {
    this.circleData = new CircleData(this.renderData, this.p);
    this.c1 = document.createElement('canvas');
  }

  /**
   * ## 设置透明的纹理
   *
   * 透明的纹理*默认会自动切换*
   *
   * @param [executeImmediately=true] - 立即执行
   *
   * 触发时机
   *
   *    - 加载背景色有误时
   *    - 执行渐变后（绘制进度超过 1000 ）检验无下一个背景时
   *    - 用户设置级别 `darkMode` 发生变化时（订阅消息时）
   */
  load(executeImmediately: boolean = true): DrawImage {
    if (dun) {
      dog.type = false;
      this.p.tag();
      dog('当前触发设置默认背景', executeImmediately);
    }
    const { renderData } = this;
    const { backgroundInfo, dpr } = renderData;
    const tag = getRandomString({
      length: 8,
      includeNumbers: true,
      includeUppercaseLetters: true,
    });
    // 重要：构建新的 48 位像素图
    this.circleData.buildImageData();
    if (dun) {
      dog('添加默认纹理', tag);
    }
    //   当前渲染的纹理（下一个）
    const nestDrawImage: DrawImage = {
      resource: this.createCirclePatternCanvas(),
      kind: 'default',
      tag,
      isDark: this.renderData.isDark,
      ...backgroundInfo,
      dpr,
    };

    // if (executeImmediately) renderData.run(); // 立即执行渐变
    this.p.tag('构建默认纹理');
    return nestDrawImage;
  }

  /**
   * ## 生成圆点平铺画布
   *
   * 先把圆点像素图铺到一块直径为 `diameter` 的小画布，
   * 再用 `createPattern` 以 repeat 方式铺满整块物理尺寸画布。
   * 无法取得任一 2d 上下文时返回小画布（保持旧行为）。
   */
  createCirclePatternCanvas() {
    const { image, diameter } = this.circleData;
    const { pixelWidth, pixelHeight } = this.renderData.backgroundInfo;
    const c2i = (this.c2i = this.c2i === 0 ? 1 : 0);
    const c2 =
      this.c2[c2i] ?? (this.c2[c2i] = document.createElement('canvas'));
    const { c1 } = this;
    const ctx = c1.getContext('2d');
    const ctxR = c2.getContext('2d');
    if (isNull(ctx) || isNull(ctxR)) return c1;

    c1.width = diameter;
    c1.height = diameter;
    ctx.clearRect(0, 0, diameter, diameter);
    ctx.globalAlpha = 1;
    ctx.putImageData(image, 0, 0);

    c2.width = pixelWidth;
    c2.height = pixelHeight;
    ctxR.clearRect(0, 0, pixelWidth, pixelHeight);
    ctxR.fillStyle = '#ffffff';
    ctxR.fillRect(0, 0, pixelWidth, pixelHeight);
    const pattern = ctxR.createPattern(c1, 'repeat');
    if (pattern) {
      ctxR.fillStyle = pattern;
      ctxR.fillRect(0, 0, pixelWidth, pixelHeight);
    }
    ctxR.globalCompositeOperation = 'source-over';
    if (dun) {
      dog.type = false;
      dog('构建一个默认纹理');
    }

    return c2;
  }

  /**
   * ## 分帧加载
   */
  rAFLoad() {}

  /**
   * ## 取消闲时加载
   */
  cancelIdleLoad() {}

  /**
   * ## dpr 变化：重建圆点纹理数据（diameter / ImageData 依赖于 dpr）
   */
  dprChange() {
    this.circleData.dprChange();
  }

  /**
   * ## 注销
   */
  destroy() {
    if (this.c1) {
      this.c1?.remove();
      this.c1.width = this.c1.height = 0;
      this.c1 = null as any;
    }
    if (this.c2) {
      this.c2.forEach(e => {
        e?.remove();
        e.width = e.height = 0;
      });
      this.c2.length = 0;
    }
    this.circleData = null as any;
  }
}
