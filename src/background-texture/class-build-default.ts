/**
 * @module @vvi/ripple/class-build-default
 * @file class-build-default.ts
 * @description 设置默认的背景图像
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-16 14:35
 * @version 2.0.0
 * @lastModified 2026-12-19 20:50
 */

import { getRandomString } from '@vvi/utils';
import type { DataWithParameters } from '../class-data-with-param';
import type { P } from '../class-performance';
import type { RenderData } from '../class-render-data';
import { dog } from '../utils/dog';
import { CircleData } from './class-circle-data';
import {
  createCanvasByColor,
  createCirclePatternCanvas,
} from './offscreen-canvas';
import type { DrawImage } from './type';

/**
 * ## 构建默认的背景图像
 */
export class BuildDefault {
  /**
   * ## 默认加载的首个背景色
   */
  private get defaultColor(): string {
    return this.options.loadingBackgroundColor[Number(this.renderData.isDark)];
  }
  /** 构建默认的使用的数据 */
  private circleData: CircleData;
  /**
   *
   */
  constructor(
    private options: DataWithParameters,
    private renderData: RenderData,
    private p: P,
  ) {
    this.circleData = new CircleData(this.renderData, this.p);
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
      dog('当前触发设置默认背景', executeImmediately);
    }
    const { renderData } = this;
    const { backgroundInfo, dpr } = renderData;
    const tag = getRandomString({
      length: 8,
      includeNumbers: true,
      includeUppercaseLetters: true,
    });
    this.buildCircleData(); // 重要：构建新的 48 位像素图
    if (dun) {
      dog('添加默认纹理', tag);
    }
    //   当前渲染的纹理（下一个）
    const nestDrawImage: DrawImage = {
      resource: this.createCanvasElement(),
      kind: 'default',
      tag,
      isDark: this.renderData.isDark,
      ...backgroundInfo,
      dpr,
    };

    // if (executeImmediately) renderData.run(); // 立即执行渐变
    return nestDrawImage;
  }

  /**
   * ##构建默认背景的圆数据
   *
   * - 初始化时默认构建此数据（初始化时不是通过 {@link setTransparentTexture()} 构建，需手动配置。 TODO： 那么问题来了，为什么不通过 setTransparentTexture 构建呢？）
   * - 每次构建新的默认背景图前构建该数据
   */
  private buildCircleData() {
    if (dun) {
      dog.type = true;
    }
    this.circleData.buildImageData();
    if (dun) {
      dog.type = true;
    }
  }

  /**
   * 虽然叫构建透明纹理，但是个 `setTransparentTexture` 没有任何关系
   * @param tag 标签
   */
  createTransparentTexture(tag: string = ''): DrawImage {
    const { backgroundInfo, isDark } = this.renderData;
    return {
      resource:
        createCanvasByColor(
          this.defaultColor,
          this.renderData.backgroundInfo,
        ) ?? this.createCanvasElement(),
      kind: 'background-color',
      tag,
      isDark,
      ...backgroundInfo,
    };
  }

  /**
   * ## 通过尺寸创建一个默认图
   *
   * 默认图像是含 {@linkplain createDefault()} 构建的 48 像素拼图
   *
   * **由于历史原因**： 该方法名携带了 `BySize` ，但是移除了尺寸参数
   */
  private createCanvasElement() {
    const { renderData, circleData } = this;
    const { backgroundInfo, dpr } = renderData;
    const { pixelWidth, pixelHeight } = backgroundInfo;
    if (dun) {
      dog.type = false;
      dog(
        '本次构建的宽度为：',
        pixelWidth,
        '高度为',
        pixelHeight,
        '分辨率为',
        dpr,
      );
    }
    return createCirclePatternCanvas({
      image: circleData.image,
      diameter: circleData.diameter,
      pixelWidth,
      pixelHeight,
    });
  }
}
