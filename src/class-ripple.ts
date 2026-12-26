/**
 * @module @vvi/class-ripple
 * @file class-ripple.ts
 * @description ripple 类，整合其他类
 * @author MrMudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ MrMudBean
 * @since 2026-01-22 03:03
 * @version 2.0.0-alpha.0
 * @lastModified 2026-12-26 16:24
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
 *
 * 分帧初始化期间 `set()` 会自动排队并在就绪后生效；如需调用 `drop()` / `fade()`
 * 等即时动作，可先 `await ripple.ready`。
 */
export class Ripples {
  /**
   * ## 最后一次使用的参数
   */
  private readonly originOptions: RipplesOptions;

  /** 性能管理 */
  private p: P;

  /** 状态管理 */
  private state!: StateStore;

  /** 节点环境 */
  private element!: ElementEnvironment;
  /**  使用参数  */
  private options!: DataWithParameters;
  /** canvas 元素及其他数据信息 */
  private elementMeta!: ElementMeta;
  /**  渲染数据  */
  private renderData!: RenderData;
  /** 构建背景逻辑 */
  private buildBackground!: BuildBackgroundTexture;
  /** webGl 支持 */
  private gl!: RippleGl;
  /** 渲染动作 */
  private renderAction!: RenderAction;

  /** 事件动作 */
  private eventAction!: EventAction;

  /**  初始化状态  */
  private environmentInitialized: boolean = false;

  /**
   * ## 模式数据
   * 近作展示默认值，值不可改
   */
  defaults = defaultData;
  /** 执行初始化的分帧 id */
  private initFrameId: number = 0;
  /** 执行列表 */
  private readonly initList: ((value?: any) => void)[] = [];
  /** 当前执行的下标 */
  private currentIndex: number = 0;
  /** 初始化完成 */
  initialized: boolean = false;
  /** 已注销 */
  destroyed: boolean = false;
  /** 等待分帧初始化完成（销毁时同样结束等待，调用方需结合 destroyed 判断） */
  ready: Promise<void> = Promise.resolve();
  private readyResolve: (() => void) | null = null;
  /** 初始化完成前暂存的 set 调用 */
  private readonly pendingSets: [keyof RipplesOptions, unknown][] = [];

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
    // 同步探测 WebGL 与浮点纹理支持：分帧初始化后真正的环境检查发生在首帧 rAF，
    // 若在这里不提前抛出，文档约定的 try...catch 将无法捕获环境不支持的情况。
    const gl = canvas.getContext('webgl');
    if (!gl) {
      throw new Error('当前浏览器不支持 WebGL');
    }
    if (!gl.getExtension('OES_texture_float')) {
      throw new Error('初始化配置出现问题，当前环境不支持 WebGl 渲染');
    }
    // defaults 仅作展示，构造时锁死一次；重启（beforeInitial）不再重复定义
    Object.defineProperty(this, 'defaults', {
      value: defaultData,
      writable: false,
      enumerable: true,
      configurable: false,
    });
    this.originOptions = { ...defaultData, ...options };
    this.p = new P();
    if (dun) {
      this.p.tag();
    }
    this.beforeInitial();
    this.initList.push(
      () => {
        this.environmentInitialized = true;
        this.element = new ElementEnvironment(canvas, this.p);
      },
      () => this.element.initializeExtensions.bind(this.element)(),
      () => this.element.initializeConfig.bind(this.element)(),
    );
    this.initList.push(
      () =>
        (this.elementMeta = new ElementMeta(
          this.options,
          this.renderData,
          this.element,
          this.state,
          this.p,
        )),
      () => this.elementMeta.setCanvasStyle.bind(this.elementMeta)(),
      () => this.elementMeta.initializeObserve.bind(this.elementMeta)(),
    );
    this.initList.push(
      () =>
        (this.buildBackground = new BuildBackgroundTexture(
          this.options,
          this.renderData,
          this.elementMeta,
          this.p,
        )),
      () => this.buildBackground.initF.bind(this.buildBackground)(),
      () => this.buildBackground.load.bind(this.buildBackground)(),
    );
    this.initList.push(
      () =>
        (this.gl = new RippleGl(
          this.options,
          this.renderData,
          this.element,
          this.p,
        )),
      () => this.gl.initDataStream.bind(this.gl)(),
      () => this.gl.initDropProgram.bind(this.gl)(),
      () => this.gl.initUpdateProgram.bind(this.gl)(),
      () => this.gl.initRenderProgram.bind(this.gl)(),
      () => this.gl.initTexture.bind(this.gl)(),
    );
    this.initList.push(() => this.initOver());
    this.initStep = this.initStep.bind(this);
    this.initFrameId = requestAnimationFrame(this.initStep);
    if (dun) {
      this.p.tag('分帧初始化');
    }
  }

  /**
   * ## 前置初始化
   */
  private beforeInitial() {
    this.initialized = false;
    this.destroyed = false;
    this.options = new DataWithParameters(this.p, this.originOptions); // 参数初始化
    this.renderData = new RenderData(this.p); // 数据初始化
    this.state = new StateStore(this.options, this.p);
    this.ready = new Promise(resolve => {
      this.readyResolve = resolve;
    });
  }

  /**
   * ## 分帧加载
   */
  initStep() {
    if (this.initialized) {
      return;
    }
    if (this.destroyed) {
      this.beforeInitial();
    }
    if (this.initFrameId) {
      window.cancelAnimationFrame(this.initFrameId);
    }
    const currentRun = this.initList[this.currentIndex];
    currentRun();
    this.currentIndex++;
    if (this.currentIndex >= this.initList.length) {
      this.initFrameId = 0;
      this.initialized = true;
      this.currentIndex = 0;
      return;
    }
    this.initFrameId = requestAnimationFrame(this.initStep);
  }

  /**
   * ## 强制同步初始化
   */
  init() {
    if (this.initialized) {
      return;
    }
    if (this.destroyed) {
      this.beforeInitial();
    }
    if (dun) {
      this.p.tag();
    }
    if (this.initFrameId) window.cancelAnimationFrame(this.initFrameId);
    this.initList.forEach((f, index) => index < this.currentIndex || f());
    this.initFrameId = 0;
    if (dun) {
      this.p.tag('同步初始化');
    }
  }

  /**
   * ## 同步构建元素
   */
  static syncBuild(canvas: HTMLCanvasElement, options?: RipplesOptions) {
    const ripple = new Ripples(canvas, options);
    ripple.init();
    return ripple;
  }

  /**
   * ## 分布初始化
   * 该方法仅用于在初始化构建时调用
   * *该方法暂未实现*
   */
  static stepBuild(canvas: HTMLCanvasElement, options?: RipplesOptions) {
    const ripple = new Ripples(canvas, options);
    return ripple;
  }

  // ---***---***---***--- 初始化部分开始  ---***---***---***---

  /**
   * ## 初始化完毕
   */
  private beforeInitialized() {
    if (!this.environmentInitialized) {
      return; // 防御性执行
    }
    this.initialized = true;
    const { state, renderData, eventAction, gl, elementMeta, buildBackground } =
      this;

    state.subscribe(buildBackground, elementMeta, gl, eventAction); // 订阅状态变化

    // 订阅建立后再重放未就绪期间的 set，使 imgUrl 等需要订阅方的参数也能生效
    this.flushPendingSets();
    this.readyResolve?.();
    this.readyResolve = null;

    // 将执行放到下一帧执行，降低初始化时对性能的影响
    renderData.animationFrameId = requestAnimationFrame(eventAction.beginWork); // 开始工作
  }

  /**
   * ## 初始化剩余部分
   */
  private initOver() {
    {
      // 这一行为什么没有在初始化的时候配置而是在这里？？？我也不太清楚
      if (this.options.playingState) {
        // 插件初始化成功 // ? 什么插件？什么鬼注释
        this.options.visible = true;
        this.options.playingState = true;
      }
    }
    this.renderAction = new RenderAction(
      this.options,
      this.renderData,
      this.element,
      this.buildBackground,
      this.gl,
      this.p,
    ); // 渲染动作初始化
    this.eventAction = new EventAction(
      this.element,
      this.options,
      this.elementMeta,
      this.renderData,
      this.buildBackground,
      this.gl,
      this.renderAction,
      this.p,
    ); // 事件动作初始化

    this.beforeInitialized(); // 初始化完成后
  }

  // ---***---***---***--- 初始化部分结束  ---***---***---***---

  /** 模拟雨滴下落  */
  raindropsFall() {
    if (!this.initialized || this.destroyed) return;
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
    if (!this.initialized || this.destroyed) return;
    this.eventAction.drop(x, y, radius, strength);
  }
  /**
   * ## 缓进缓出
   */
  fade() {
    if (!this.initialized || this.destroyed) return;
    this.renderAction.beforeFade();
  }

  /** 暂停动画涟漪状态   */
  pause() {
    if (this.destroyed) return;
    // this.options.running = false;
    this.set('playingState', false);
  }

  /**  播放动画涟漪状态  */
  play() {
    if (this.destroyed) return;
    // this.options.running = true;
    this.set('playingState', true);
  }

  /** 切换当前状态   */
  changePlayingState(): boolean {
    if (this.destroyed) return false;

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
    if (this.destroyed) return;
    this.applySet(property, value);
    if (!this.initialized) {
      // 订阅尚未建立：options 已更新（get / changePlayingState 可立即读到），
      // 待订阅建立后重放一次 dispatch，使 imgUrl 等依赖订阅方的参数生效
      this.pendingSets.push([property, value]);
    }
  }

  /** 应用一次 set 并同步最近一次生效配置 */
  private applySet(property: keyof RipplesOptions, value: unknown) {
    this.state.set(this.options, property, value);
    if (Object.hasOwn(this.originOptions, property)) {
      this.originOptions[property] = this.options[property] as any;
    }
  }

  /** 订阅建立后重放初始化完成前的 set */
  private flushPendingSets() {
    while (this.pendingSets.length) {
      const [property, value] = this.pendingSets.shift()!;
      this.state.set(this.options, property, value);
    }
  }
  /**
   * 获取某一个参数的当前值
   * @param property 要获取的键
   * @returns 在完成注销后访问值将会获得 `null`
   * @remarks 破坏性变更：返回值由 `DataWithParameters[T]` 扩展为 `DataWithParameters[T] | null`，
   * 直接解引用返回值的调用方需要自行判空
   */
  get<T extends keyof RipplesOptions>(
    property: T,
  ): DataWithParameters[T] | null {
    if (this.destroyed) return null;
    return this.options[property];
  }

  /**  销毁  */
  destroy() {
    if (this.destroyed) return;
    const { renderData } = this;
    if (dun) {
      dog('执行销毁');
    }
    this.pendingSets.length = 0;
    this.readyResolve?.();
    this.readyResolve = null;
    if (this.initFrameId) window.cancelAnimationFrame(this.initFrameId);
    this.currentIndex = 0;
    this.initialized = false;
    this.renderAction?.destroy();
    this.eventAction?.destroy();
    /// 销毁当前对  WebGLRenderingContext 的引用
    if (this.gl) {
      this.gl.destroy();
      this.gl = null as unknown as never;
    }
    this.buildBackground?.destroy();
    this.elementMeta?.destroy();

    if (renderData) {
      renderData?.destroy();
      /// 销毁执行上下文本身
      Object.keys(renderData).forEach(
        e => (renderData[e as never] = null as never),
      );
      this.renderData = null as never;
    }
    this.state.state.destroy();
    this.destroyed = true;
  }
}
