/**
 * @module @vvi/ripple/class-build-linear-gradient
 * @file class-linear-gradient.ts
 * @description 构建线形渐变
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-16 20:13
 * @version 2.0.0
 * @lastModified 2026-12-24 12:56
 */

import { isArray, isNull } from '@vvi/is';
import type { DataWithParameters } from '../class-data-with-param';
import type { ElementMeta } from '../class-element-meta';
import type { P } from '../class-performance';
import type { RenderData } from '../class-render-data';
import { dog } from '../utils/dog';
import { supportColor } from './check-color';
import type { DrawImage } from './type';

/**
 * ## 构建线形渐变
 */
export class BuildLinearGradient {
  /**
   * ## 离屏 canvas
   */
  private readonly c1: HTMLCanvasElement[] = [];
  /**
   * ## 当前的下标
   */
  private currentIndex: 0 | 1 = 0;
  /**
   *
   */
  constructor(
    private options: DataWithParameters,
    private elementMeta: ElementMeta,
    private renderData: RenderData,
    private p: P,
  ) {}
  /**
   * ## 解析
   */
  parse(): string[] {
    const { options, elementMeta } = this;
    const { originStyle } = elementMeta;
    if (dun) {
      dog.type = false;
    }

    const { imgUrl } = options;
    if (
      isArray(imgUrl) &&
      imgUrl.length > 1 &&
      imgUrl.every(e => supportColor(e))
    )
      return imgUrl;

    if (originStyle.backgroundImage.includes('linear-gradient')) {
      return originStyle.backgroundImage
        .replace(/^.*linear-gradient\((.*)\).*$/, '$1')
        .split('),')
        .map(e => {
          e = e.trim();
          if (!e.endsWith(')')) e += ')';
          return e;
        })
        .filter(e => supportColor(e));
    }
    return [];
  }

  /**
   *
   */
  is() {
    return this.parse().length > 1;
  }
  /**
   * ##构建渐变背景色图
   *
   * 触发时机：仅在下载背景图不可用时尝试创建渐变背景
   */
  load(): DrawImage | undefined {
    if (dun) {
      dog.type = false;
    }
    const { options, elementMeta, renderData } = this;
    const { originStyle } = elementMeta;
    const { dpr, backgroundInfo, isDark } = renderData;
    const { pixelWidth, pixelHeight, styleWidth, styleHeight } = backgroundInfo;
    if (dun) {
      dog('渐变校验前', originStyle, options.imgUrl);
    }
    this.options.imageKind = 'linear-gradient';
    const colorList = this.parse();
    const index = (this.currentIndex = this.currentIndex === 0 ? 1 : 0);
    const canvas =
      this.c1[index] ?? (this.c1[index] = document.createElement('canvas'));

    const ctx = canvas.getContext('2d');
    if (isNull(ctx)) return undefined;
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pixelWidth, pixelHeight);
    const gradient = ctx.createLinearGradient(0, 0, 0, pixelHeight);
    colorList.forEach((e, i) => {
      gradient.addColorStop(i / (colorList.length - 1), e);
    });
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, pixelWidth, pixelHeight);

    return {
      resource: canvas,
      kind: 'linear-gradient',
      tag: this.crateLinearTag(colorList),
      isDark: isDark,
      ...backgroundInfo,
    };
  }
  /**
   * ## 构建渐变标签
   */
  crateLinearTag(colorList: string[]) {
    return `linear-gradient(${colorList.join(', ')})`;
  }

  /**
   * ## 注销
   */
  destroy() {
    this.c1.forEach(e => {
      if (e) {
        e.remove();
        e.width = e.height = 0;
      }
    });
    this.c1.length = 0;
  }
}
