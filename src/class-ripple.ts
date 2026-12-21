/**
 * @module @vvi/class-ripple
 * @file class-ripple.ts
 * @description ripple 类，整合其他类
 * @author MrMudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ MrMudBean
 * @since 2026-01-22 03:03
 * @version 2.0.0-alpha.0
 * @lastModified 2026-12-21 11:33
 */
import { BuildBackgroundTexture } from './background-texture/index';
import { DataWithParameters } from './class-data-with-param';
import { ElementEnvironment } from './class-element-environment';
import { ElementMeta } from './class-element-meta';
import { EventAction } from './class-event-action';
import { P } from './class-performance';
import { RenderAction } from './class-render-action';
import { RenderData } from './class-render-data';
import { StateStore } from './class-state-store';
import { RippleGl } from './class-webgl';
import type { RipplesOptions } from './types';
import { defaultData } from './utils/data-default';
import { dog } from './utils/dog';

/**
 * ## 水波动涟漪的效果
 *
 * 魔改自大佬的[jQuey 代码](https://github.com/sirxemic/jquery.ripples)
 *
 * 该类中**大量使用浏览器环境 API**，所以在使用时需注意初始化位置及环境
 *
 * **该类并不总是能正常初始化**，在使用时需要使用 `try...catch...` 进行捕捉
 *
 * @example
 * ```ts
 * import { Ripples } from '@vvi/ripples';
 *
 * let ripple;
 * let canvas = document.querySelector('canvas');
 * try {
 *  ripple = new Ripples(canvas);
 * } catch {
 *  console.log('未能实例化 Ripple')
 * }
 * ```
 */
export class Ripples {
  /** 性能管理 */
  private p: P;

  /** 状态管理 */
  private state: StateStore;

  /** 节点环境 */
  private element: ElementEnvironment;
  /**  使用参数  */
  private options: DataWithParameters;
  /** canvas 元素及其他数据信息 */
  private elementMeta: ElementMeta;
  /**  渲染数据  */
  private renderData: RenderData;
  /** 构建背景逻辑 */
  private buildBackground: BuildBackgroundTexture;
  /** webGl 支持 */
  private gl: RippleGl;
  /** 渲染动作 */
  private renderAction: RenderAction;

  /** 事件动作 */
  private eventAction: EventAction;

  /**  初始化状态  */
  private initialized: boolean = false;

  private defaults = defaultData;

  /**
   * ## 构建 Ripple 对象
   * 该类并不能总是如期执行：
   *    - 执行设备不支持 WebGl
   * @param canvas canvas 元素 dom 节点
   * @param options 使用参数
   * - accelerating  加速光标移动触发，类似于扰动系数，及作用与鼠标或手指触发，缺省为 `1`
   * - crossOrigin 原始样式
   * - darkMode 暗黑模式，仅用于在默认的背景图时更改默认背景图的背景色，如果使用了 `imgUrl` 配置，请执行处理色差异常
   * - dropRadius 波动强度，值越小，波动效果越大，缺省值为 `12`
   * - imgUrl    原始背景图片地址
   * - idleFluctuations  闲置波动，在光标交互不触发时，将触发模拟雨滴，缺省为 `true`
   * - interactive 光标交互，缺省为 `true` ，关闭须显示传入 `false` 值
   * - loadingBackgroundColor 初始化加载时背景色，可为单色值或双色值数组（**该值仅在初始化用到，后续更改该值直接舍弃**）
   * - perturbation 扰动系数，值越大，对原背景造成干涉越强，缺省为   `0.01`
   * - playingState 当前的播放状态，缺省为 `true` ，设定为 `false` 时并不关闭，而是暂停
   * - raindropsTimeInterval 雨滴滴落的间隔，缺省为 `3650`，可设置区间为 `10 ~ 12000`，值越小，雨越大
   * - resolution 分波速，值越小，波动越快。缺省为 `360`
   *
   * **该类并不总是能正常初始化**，在使用时需要使用 `try...catch...` 进行捕捉
   *
   * @example
   * ```ts
   * import { Ripples } from '@vvi/ripples';
   *
   * let ripple;
   * let canvas = document.querySelector('canvas');
   * try {
   *  ripple = new Ripples(canvas);
   * } catch {
   *  console.log('未能实例化 Ripple')
   * }
   * ```
   */
  constructor(canvas: HTMLCanvasElement, options?: RipplesOptions) {
    this.p = new P();
    if (dun) {
      this.p.tag();
    }
    this.element = this.initialElementEnvironment(canvas); // 初始化元素环境
    this.options = this.initialRippleParam(options); // 参数初始化
    this.renderData = this.initialRenderData(); // 数据初始化
    this.state = this.initialState();
    this.elementMeta = this.initialElementMeta(); // 元数据初始化
    this.buildBackground = this.initialBuildBackground(); // 构建背景初始化
    this.gl = this.initialGl(); // 初始化 gl
    {
      // 这一行为什么没有在初始化的时候配置而是在这里？？？我也不太清楚
      if (this.options.playingState) {
        // 插件初始化成功 // ? 什么插件？什么鬼注释
        this.options.visible = true;
        this.options.playingState = true;
      }
    }
    this.renderAction = this.initialRenderAction(); // 渲染动作初始化
    this.eventAction = this.initialEventAction(); // 事件动作初始化
    if (dun) {
      this.p.tag('初始化完成');
    }
    this.afterInitialized(); // 初始化完成后
  }

  // ---***---***---***--- 初始化部分开始  ---***---***---***---

  /**
   * ## 初始化使用参数
   */
  private initialRippleParam(options?: RipplesOptions) {
    // 默认参数初始化
    Object.defineProperty(this, 'defaults', {
      value: defaultData,
      writable: false,
      enumerable: true,
      configurable: false,
    });

    return new DataWithParameters(this.p, options);
  }
  /**
   * ## 初始化元素环境
   */
  private initialElementEnvironment(
    canvas: HTMLCanvasElement,
  ): ElementEnvironment {
    this.initialized = true;
    return new ElementEnvironment(canvas, this.p);
  }
  /**
   * ## 初始化状态管理
   */
  private initialState() {
    return new StateStore(this.options, this.p);
  }

  /**
   * ## 初始化原属元数据
   */
  private initialElementMeta() {
    return new ElementMeta(
      this.options,
      this.renderData,
      this.element,
      this.state,
      this.p,
    );
  }
  /**
   * ## 初始化渲染数据
   */
  private initialRenderData() {
    return new RenderData(this.p);
  }

  /**
   * ## 初始化构建背景
   */
  private initialBuildBackground() {
    return new BuildBackgroundTexture(
      this.options,
      this.renderData,
      this.elementMeta,
      this.p,
    );
  }

  /**
   * ## 初始化 gl
   */
  private initialGl() {
    return new RippleGl(this.options, this.renderData, this.element, this.p);
  }

  /**
   * ## 初始化渲染动作
   */
  private initialRenderAction() {
    return new RenderAction(
      this.options,
      this.renderData,
      this.element,
      this.buildBackground,
      this.gl,
      this.p,
    );
  }

  /**
   * ## 初始化事件动作
   *
   * @returns
   */
  private initialEventAction() {
    return new EventAction(
      this.element,
      this.options,
      this.elementMeta,
      this.renderData,
      this.buildBackground,
      this.gl,
      this.renderAction,
      this.p,
    );
  }

  /**
   * ## 初始化完毕
   */
  private afterInitialized() {
    if (this.initialized) {
      this.state.subscribe(
        this.buildBackground,
        this.elementMeta,
        this.gl,
        this.eventAction,
      ); // 订阅状态变化

      /// 下面这一行是没有用的代码，写只是单纯的手贱
      this.state.state.subscribeAll(state => console.log(state)); // 监听所有状态变化
      // 将执行放到下一帧执行，降低初始化时对性能的影响
      this.renderData.animationFrameId = requestAnimationFrame(
        this.eventAction.beginWork,
      ); // 开始工作
    }
  }

  // ---***---***---***--- 初始化部分结束  ---***---***---***---

  /** 模拟雨滴下落  */
  raindropsFall() {
    this.eventAction.raindropsFall();
  }

  /**
   * 公共方法，触发
   * @param x
   * @param y
   * @param radius
   * @param strength
   */
  drop(x: number, y: number, radius: number, strength: number) {
    this.eventAction.drop(x, y, radius, strength);
  }
  /**
   * ## 缓进缓出
   */
  fade() {
    this.renderAction.beforeFade();
  }

  /** 暂停动画涟漪状态   */
  pause() {
    // this.options.running = false;
    this.set('playingState', false);
  }

  /**  播放动画涟漪状态  */
  play() {
    // this.options.running = true;
    this.set('playingState', true);
  }

  /** 切换当前状态   */
  changePlayingState(): boolean {
    const { options } = this;
    if (dun) {
      dog.type = !1;
      dog('当前执行切换状态');
    }
    const newState = !options.playingState;
    // options.running = newState;
    this.set('playingState', newState);
    if (dun) {
      dog('更新后的状态', options.playingState);
      dog.type = !0;
    }
    return newState;
  }
  /**
   *  给初始化变量赋值
   * @param property
   * @param value
   */
  set(property: keyof RipplesOptions, value: unknown) {
    this.state.set(this.options, property, value);
  }
  /**
   * 获取某一个参数的当前值
   * @param property 要获取的键
   */
  get<T extends keyof RipplesOptions>(property: T): DataWithParameters[T] {
    return this.options[property];
  }

  /**  销毁  */
  destroy() {
    const { renderData } = this;
    if (dun) {
      dog('执行销毁');
    }
    this.renderAction.destroy();

    this.buildBackground.destroy();
    this.eventAction.destroy();
    {
      /// 销毁当前对  WebGLRenderingContext 的引用
      if (this.gl) {
        this.gl.destroy();
        this.gl = null as unknown as never;
      }
    }
    if (dun) {
      dog('销毁 render 证据');
    }
    renderData.destroy();
    /// 销毁执行上下文本身
    Object.keys(renderData).forEach(
      e => (renderData[e as never] = null as never),
    );
    this.renderData = null as never;
    this.state.state.destroy();
    this.elementMeta.destroy();
  }
}
