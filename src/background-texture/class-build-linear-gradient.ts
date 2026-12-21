/**
 * @module @vvi/ripple/class-build-linear-gradient
 * @file class-build-linear-gradient.ts
 * @description 构建线形渐变
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-16 20:13
 * @version 2.0.0
 * @lastModified 2026-12-21 11:39
 */

import { isArray, isNull } from '@vvi/is';
import type { DataWithParameters } from '../class-data-with-param';
import type { ElementMeta } from '../class-element-meta';
import type { P } from '../class-performance';
import type { RenderData } from '../class-render-data';
import { dog } from '../utils/dog';
import { createLinearGradientCanvas } from './offscreen-canvas';
import type { DrawImage } from './type';

/**
 *
 */
export class BuildLinearGradient {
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
    if (
      !/linear-gradient\(.*\)/.test(originStyle.backgroundImage) &&
      !isArray(options.imgUrl)
    ) {
      if (dun) {
        dog('当前不符合渐变配置');
        dog.type = true;
      }
      return [];
    }

    const { imgUrl } = options;

    return (
      ((isArray(imgUrl) && imgUrl.length > 1 && imgUrl) ||
        originStyle?.backgroundImage
          .replace(/^.*linear-gradient\((.*)\).*$/, '$1')
          .split('),')
          .map(e => {
            e = e.trim();
            if (!e.endsWith(')')) e += ')';
            return e;
          })
          .filter(e => e.startsWith('rgb') || e.startsWith('#'))) ??
      []
    );
  }

  /**
   *
   */
  is() {
    return this.parse().length > 2;
  }
  /**
   * ##构建渐变背景色图
   *
   * 触发时机：仅在下载背景图不可用时尝试创建渐变背景
   */
  load(): DrawImage | undefined {
    if (dun) {
      dog.type = true;
    }
    const { options, elementMeta, renderData } = this;
    const { originStyle } = elementMeta;
    if (dun) {
      dog('渐变校验前', originStyle, options.imgUrl);
    }
    this.options.imageKind = 'linear-gradient';

    const colorList = this.parse();

    /**  构建画布  */
    const { backgroundInfo, isDark } = renderData;
    const canvas = createLinearGradientCanvas({ ...backgroundInfo, colorList });
    if (isNull(canvas)) {
      if (dun) {
        dog('未获取执行上下文');
      }
      return;
    }
    // if (renderData.isTransitioning && !isEmptyArray(options.toBeList)) {
    //   /// 当前处于渐变过程，仅保留第一个
    //   options.toBeList.length = 1;
    // } else {
    //   /// 当前不在渐变状态，直接清空渲染层
    //   options.toBeList.length = 0;
    // }

    return {
      resource: canvas,
      kind: 'linear-gradient',
      tag: colorList.join('_'),
      isDark: isDark,
      ...backgroundInfo,
    };
    // if (dun) {
    //   dog('添加了渐变背景', colorList);
    // }
    // renderData.run();
  }
}
