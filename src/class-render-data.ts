/**
 * @module @vvi/class-render-data
 * @file class-render-data.ts
 * @description 渲染数据类。该类是渲染前数据仓储，但是低于元素数据
 * @author MrMudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ MrMudBean
 * @since 2026-01-22 02:56
 * @version 2.0.0-alpha.0
 * @lastModified 2026-12-19 22:31
 */

import { isNumber } from '@vvi/is';
import { createBezier } from '@vvi/utils';
import { type BackgroundInfo, type DrawImage } from './background-texture/type';
import type { P } from './class-performance';
import type { TextureBoundarySource } from './types';
import {
  defaultBackgroundInfo,
  defaultTextureBoundarySource,
  drawProgressStep,
  MaxDpr,
  MinDpr,
} from './utils/data-default';
import { dog } from './utils/dog';

/**
 * ## 原始数据类
 * 记录了除参数数据外的运行数据
 */
export class RenderData {
  /** 第一次加载 */
  firstRun: boolean = true;

  /**
   * ## 暗黑模式
   * 该值是通过检测当前的宿主环境实际值，在实际使用时将被用户设定值覆盖
   */
  private _isDark: boolean = false;
  /**
   * ## 当前是否为暗黑模式
   *
   * 用户设定 > 宿主环境检测值
   */
  get isDark(): boolean {
    return this._isDark ?? false;
  }

  /**
   * ## 设定环境检测暗黑模式值
   * 该值在实际设置时将被用户设定值覆盖（设置该值的时候）
   */
  set isDark(newValue: boolean) {
    this._isDark = Boolean(newValue);
  }
  /**
   * 上一次雨滴滴落的时间
   *
   * 该时间更新触发时机：
   * - 2.2s 内没有事件触发
   * - 鼠标交互更新
   */
  lastRaindropsFallTime: number = 0; // 该值不为 0 将会导致

  /**  图像资源的配置  */
  imageSource: string = '';

  /** 事件  */
  events: {
    mousemove: (e: MouseEvent) => void;
    mousedown: (e: MouseEvent) => void;
    touchmove: (e: TouchEvent) => void;
    touchstart: (e: TouchEvent) => void;
  } = {} as never;

  /**  渲染 id  */
  animationFrameId: number = 0;

  /**  缺省背景图时的事件 id  */
  transparentId: number = setTimeout(Boolean);
  /**  绘制进度 (千分制)*/
  private drawProgress: number = 0;
  /**  是否处于绘制过渡状态  */
  isTransitioning: boolean = false;

  /** 查看当前进度 */
  get currentProgress(): number {
    return this.drawProgress / 1000;
  }

  /**
   * ## 当前应当渲染的透明度
   */
  get currentTransparency(): number {
    /**
     * 首次运行时判定是否是暗黑模式，时则采用缓进模式
     */
    const now = this.firstRun
      ? this.isDark
        ? this.easeIn(this.currentProgress)
        : this.fastIn(this.currentProgress)
      : this.currentProgress;
    return now;
  }

  /** 缓慢开始 */
  easeIn: (t: number) => number = createBezier(0.9, 0.4, 0.4, 1.0);
  /** 快速开始 */
  fastIn: (t: number) => number = createBezier(0.2, 0.9, 0.3, 1.0);

  /** 屏幕分辨率 */
  private _dpr: number;

  /**
   * # 设备分辨率
   */
  get dpr(): number {
    return this._dpr;
  }

  /**
   *  ## 背景页面的数据
   */
  backgroundInfo: BackgroundInfo = defaultBackgroundInfo;

  /**
   * ## 上一次的背景页面信息
   */
  lastBackgroundInfo: BackgroundInfo = defaultBackgroundInfo;

  /**
   * ## 纹理边界数据快照
   *
   * 集中父级样式的读取到这里，由低频回调刷新。
   * computeTextureBoundaries 每帧只读它，不再访问 DOM。
   */
  textureBoundarySource: TextureBoundarySource = defaultTextureBoundarySource;

  /**
   * ## 将渲染的绘制图像列表
   * 该值仅出现在需要渐变过程中，一旦渐变完成，实际渲染的值就成了最后渲染的值
   */
  readonly toBeList: DrawImage[] = [];

  /**
   * ## 最后使用
   * 如果 toBeList 为空值，则当前渲染的为此纹理绘制的图像
   */
  lastDrawImage: DrawImage;
  /**
   * ## 当前绘制的图像  
   * 永远必须存在的渲染项，在过度时展示的是过渡中的状态
   */
  currentDrawImage: DrawImage;

  /**
   * ## 当前图片数据（方便注销）
   */
  currentImage: HTMLImageElement;

  /**
   * ## 当前是否在下载图像资源
   */
  private currentLoadInfo = {
    load: false,
    src: '',
    tag: '',
    isDark: false,
    width: 0,
    height: 0,
    dpr: 0,
  };

  /**
   * ## 当前是否在下载图像资源
   */
  private lastLoadInfo = {
    load: false,
    src: '',
    tag: '',
    isDark: false,
    width: 0,
    height: 0,
    dpr: 0,
  };

  /**
   *
   */
  constructor(private p: P) {
    this._dpr = this.getCurrentDpr(); // 初始化设备像素比
    this.currentImage = new Image();
    this.currentDrawImage = this.lastDrawImage = {
      resource: this.currentImage,
      kind: 'default',
      tag: '初始化',
      isDark: this.isDark,
      ...this.backgroundInfo,
    };
  }

  /**
   * ## 执行渐变
   * **非实际工作执行更新**，仅更新变量状态，在 requestAnimationFrame 中判定这些变量执行
   * 本来想以强制归 0 的方式让动画更流畅，但是这里（曾尝试在逆向渐变开始前直接归 0）归 0 又导致了渐变的不连贯，甚至是直接变白的效果
   */
  run() {
    //如果当前正处于渐变过程，直接退出，让渐变自己处理当前的状态
    if (this.isTransitioning) return;
    this.resetDP(); // 重置进度
    this.isTransitioning = true;
  }

  /** 重置进度 */
  resetDP() {
    if (this.drawProgress > 100 && this.firstRun) {
      this.firstRun = false;
    }
    this.drawProgress = 0;
  }

  /** 进度增加 */
  dPAdd() {
    const { firstRun } = this;
    this.drawProgress += firstRun ? drawProgressStep / 1.5 : drawProgressStep;
  }

  /** 是否结束 */
  isEnd() {
    return this.drawProgress > 1000;
  }

  /**
   * # 重置设备像素比
   * @returns - 返回当前的设备像素比
   */
  getCurrentDpr() {
    const value = Math.round(
      Math.max(MinDpr, Math.min(window.devicePixelRatio || MinDpr, MaxDpr)),
    );
    if (!isNumber(value) || isNaN(value)) {
      return 1;
    }
    return value;
  }

  /**
   *  ## 设置尺寸
   */
  setSize(width: number, height: number) {
    // 背景的尺寸
    this.backgroundInfo = {
      styleWidth: width,
      styleHeight: height,
      pixelWidth: Math.floor(width * this.dpr),
      pixelHeight: Math.floor(height * this.dpr),
      dpr: this.dpr,
    };
  }

  /**
   * ## pdr 发生变化
   */
  dprChange() {
    this._dpr = this.getCurrentDpr();
    this.setSize(
      this.backgroundInfo.styleWidth,
      this.backgroundInfo.styleHeight,
    );
  }

  /**  销毁  */
  destroy() {
    if (this.animationFrameId)
      window.cancelAnimationFrame(this.animationFrameId);
    if (this.transparentId) {
      if (dun) {
        dog('清理时间 id', this.transparentId);
      }
      clearTimeout(this.transparentId);
    }
    this.currentDrawImage = null as any;
    this.lastDrawImage = null as any;
    this.currentImage.remove();
    this.currentImage = null as any;
    this.toBeList.length = 0;
  }
}
