/**
 * @module @vvi/ripple/class-build-color
 * @file class-color.ts
 * @description 设置为纯色
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-16 20:34
 * @version 2.0.0
 * @lastModified 2026-12-22 20:36
 */

import { isArray, isNull } from '@vvi/is';
import type { DataWithParameters } from '../class-data-with-param';
import type { ElementMeta } from '../class-element-meta';
import type { P } from '../class-performance';
import type { RenderData } from '../class-render-data';

import { dog } from '../utils/dog';
import { isNoneBackGroundColor } from '../utils/tools';
import { createCanvasByColor } from './offscreen-canvas';
import type { DrawImage } from './type';

/**
 *
 */
export class BuildBackgroundColor {
  /**
   * ## 离屏渲染的值
   */
  // private c1: HTMLCanvasElement;
  /**
   *
   */
  constructor(
    private options: DataWithParameters,
    private renderData: RenderData,
    private elementMeta: ElementMeta,
    private p: P,
  ) {}

  /**
   * ## 解析
   */
  parse() {
    const { elementMeta, options, renderData } = this;
    const { originStyle } = elementMeta;
    return (
      (isArray(options.imgUrl) &&
        options.imgUrl.length === 1 &&
        options.imgUrl[0]) ||
      originStyle?.backgroundColor ||
      (renderData.isDark ? '#000000' : '#ffffff')
    );
  }
  /**
   * ## 判定是否是纯色
   * @returns
   */
  is() {
    const { options, elementMeta } = this;
    const { originStyle } = elementMeta;
    if (dun) {
      dog.type = false;
    }
    if (
      isNoneBackGroundColor(originStyle.backgroundColor) &&
      (!isArray(options.imgUrl) || options.imgUrl.length !== 1)
    ) {
      if (dun) {
        dog('当前没有配置背景色');
        dog.type = true;
      }
      return false;
    }
    return true;
  }

  /**
   * ## 加载
   */
  load(): DrawImage | undefined {
    const { renderData } = this;
    if (dun) {
      dog.type = true;
    }
    // 验证不完全
    if (!this.is()) {
      return;
    }
    const { backgroundInfo } = renderData;
    const drawColor = this.parse();
    const canvas = createCanvasByColor(drawColor, backgroundInfo);
    this.options.imageKind = 'background-color';
    if (isNull(canvas)) {
      // 如果没有构建 canvas ，直接设置为透明
      return;
    }

    const nestDrawImage: DrawImage = {
      resource: canvas,
      kind: 'background-color',
      tag: drawColor,
      isDark: renderData.isDark,
      ...backgroundInfo,
    };
    if (dun) {
      dog('添加了背景色', drawColor, nestDrawImage);
    }
    // renderData.run(); // 执行渐变
    return nestDrawImage;
  }
}
