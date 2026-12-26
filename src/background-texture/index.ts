/**
 * @module @vvi/class-build-background
 * @file index.ts
 * @description 构建默认的页面
 * @author MrMudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ MrMudBean
 * @since 2026-01-22 14:17
 * @version 2.0.0-alpha.0
 * @lastModified 2026-12-25 21:51
 */

import { isString } from '@vvi/is';
import type { DataWithParameters } from '../class-data-with-param';
import type { ElementMeta } from '../class-element-meta';
import type { P } from '../class-performance';
import type { RenderData } from '../class-render-data';
import type { DrawImageKind } from '../types';
import { dog } from '../utils/dog';
import { BuildBackgroundColor } from './class-color';
import { BuildDefault } from './class-default';
import { BuildImage } from './class-image';
import { BuildLinearGradient } from './class-linear-gradient';
import type { DrawImage } from './type';

/**
 * ## 构建背景
 * 触发构建：
 *
 * - 重新尝试加载图片
 *    - 父级尺寸发生变化时
 *    - 用户设定级别 `imgUrl` 发生变化时（在协调类中订阅）
 *    - 初始化 GL 数据时
 * -  加载默认背景
 *    - 加载背景色有误时
 *    - 执行渐变后（绘制进度超过 1000 ）检验无下一个背景时
 *    - 用户设置级别 `darkMode` 发生变化时（订阅消息时）
 *
 */
export class BuildBackgroundTexture {
  /**
   * ## 默认加载的首个背景色
   */
  private get defaultColor(): string {
    return this.options.loadingBackgroundColor[Number(this.renderData.isDark)];
  }
  /**
   * ## 默认
   */
  default: BuildDefault;
  /**
   * ## 纯色图
   */
  color: BuildBackgroundColor;
  /**
   * ## 渐变图
   */
  gradient: BuildLinearGradient;
  /**
   * ## 图像图
   */
  image: BuildImage;

  /** 当前正在分帧加载 */
  loading: boolean = false;

  /**
   * ## 背景构建
   * @param options - 用户设定参数
   * @param renderData - 渲染使用数据
   * @param elementMeta - canvas 数据
   */
  constructor(
    private readonly options: DataWithParameters,
    private readonly renderData: RenderData,
    private readonly elementMeta: ElementMeta,
    private readonly p: P,
  ) {
    if (dun) {
      this.p.tag();
    }
    this.loadRAFDefault = this.loadRAFDefault.bind(this);
    this.initF = this.initF.bind(this);
    this.load = this.load.bind(this);

    this.default = new BuildDefault(this.renderData, this.p);
    this.color = new BuildBackgroundColor(
      this.options,
      this.renderData,
      this.elementMeta,
      this.p,
    );

    this.gradient = new BuildLinearGradient(
      this.options,
      this.elementMeta,
      this.renderData,
      this.p,
    );

    this.image = new BuildImage(
      this.options,
      this.elementMeta,
      this.renderData,
      this.p,
    );

    if (dun) {
      this.p.tag('初始化构建背景纹理图');
    }
  }

  /**
   * ## 初始化第一个背景
   */
  initF() {
    const { renderData } = this;
    /**
     * ## 最后使用的渲染项
     * ~这里其实是第一次渲染的项，但由于该项是直接贴上去的，所以，现在要做一些修整。~
     * ~让第一张背景渲染不那么突兀~
     */
    renderData.currentDrawImage = renderData.lastDrawImage =
      this.createTransparentTexture('first-run');
  }
  /**
   * ## 加载
   *
   * 不保证能及时响应到当前帧，且会判定完整的
   */
  async load() {
    try {
      this.renderData.nestImage(
        (this.image.is() && (await this.image.load())) ||
          (this.gradient.is() && this.gradient.load()) ||
          (this.color.is() && this.color.load()) ||
          this.default.load(),
      );
    } catch {
      // 没有要执行的事件
    }
  }

  /**
   * ## 加载默认的背景
   */
  loadDefault() {
    const { renderData } = this;
    const { spareDefaultDrawImage } = renderData;

    if (spareDefaultDrawImage) {
      renderData.nestImage(spareDefaultDrawImage);
    } else {
      renderData.nestImage(this.default.load());
    }
    this.loading = false;
    this.default.cancelIdleLoad();
  }

  /**
   * ## 加载一个闲时默认背景图像
   */
  loadRAFDefault(timestamp?: number) {
    const { renderData } = this;
    if (dun) {
      this.p.tag();
    }
    if (!timestamp) {
      /// 上一个还未完成，当前又要请求申请新的备用默认背景
      if (this.loading) return this.p.tag('加载分帧默认动画（被拒绝）');
      this.loading = true;
    }
    this.default.rAFLoad();
    if (renderData.spareDefaultDrawImage) {
      this.loading = false;
      this.p.tag('加载分帧默认动画（完成）');
      return;
    }
    this.p.tag('加载分帧默认动画（继续）');
    renderData.rAFDefaultId = window.requestAnimationFrame(this.loadRAFDefault);
  }

  /**
   * ## 简单判定当前的模式
   */
  is(): DrawImageKind {
    return (
      (this.image.is() && 'image') ||
      (this.gradient.is() && 'linear-gradient') ||
      (this.color.is() && 'background-color') ||
      'default'
    );
  }

  /**
   * ## 加载透明纹理
   *
   * 该方法仅用于初始化加载默认背景或重暂停恢复时加载默认的背景。
   *
   * @param tag 标签
   */
  createTransparentTexture(tag: string = ''): DrawImage {
    const { backgroundInfo, isDark } = this.renderData;
    return {
      resource:
        this.color.createResource(this.defaultColor) ??
        this.default.createCirclePatternCanvas(),
      kind: 'background-color',
      tag,
      isDark,
      ...backgroundInfo,
    };
  }

  /**
   *  ## 是否能执行渐变
   *
   * 返回值为 true 时禁止渐变
   */
  forbiddenRunSide(): boolean {
    if (dun) {
      dog.type = true;
    }
    const { renderData } = this;
    const { backgroundInfo, lastDrawImage } = renderData;
    const { styleWidth, styleHeight } = backgroundInfo;
    const { tag, kind } = lastDrawImage;
    /**  宽相等  */
    const widthIsEqual = lastDrawImage.styleWidth === styleWidth;
    /**  高相等  */
    const heightIsEqual = lastDrawImage.styleHeight === styleHeight;
    /**  尺寸没有变换  */
    const sizeEqual = widthIsEqual && heightIsEqual;

    if (!sizeEqual) return false;

    if (this.image.is()) {
      /**  当前的渲染地址  */
      const newImageSource = this.image.parse();
      // 尺寸相同，资源相同，禁止变化
      if (
        kind === 'image' &&
        isString(newImageSource) &&
        newImageSource === tag
      )
        return true;
      if (dun) {
        dog('通过图片校验');
      }
    }
    if (this.gradient.is()) {
      /**  新的获取的渐变资源  */
      const newGradientValue = this.gradient.parse();
      // 渐变禁止执行变化
      if (
        kind === 'linear-gradient' &&
        this.gradient.crateLinearTag(newGradientValue) === tag
      )
        return true;
      if (dun) {
        dog('通过渐变校验', newGradientValue, tag);
      }
    }
    if (this.color.is()) {
      /**  当前的背景色值  */
      const newBackgroundColor = this.color.parse();
      //  当前渲染为色值，且色值发生了变化
      if (kind === 'background-color' && tag === newBackgroundColor)
        return true;
      if (dun) {
        dog('通过背景色校验');
      }
    }
    return false;
  }

  /**
   * ## dpr 变化：通知默认背景重建圆点纹理
   */
  dprChange() {
    this.default.dprChange();
  }

  /**
   * ## 注销
   */
  destroy() {
    this.image.destroy();
    this.gradient.destroy();
    this.color.destroy();
    this.default.destroy();
  }
}
