/**
 * @module @vvi/class-element-html-meta
 * @file class-element-meta.ts
 * @description 构建元素节点数据。该类是在环境基类和参数共同控制下进行调控数据
 * @author MrMudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ MrMudBean
 * @since 2026-01-21 21:32
 * @version 2.0.0-alpha.0
 * @lastModified 2026-12-15 14:53
 */

import { setStyle } from '@vvi/browser';
import { isEmptyArray } from '@vvi/is';
import type { StateManager } from '@vvi/state';
import { debounce, enArr } from '@vvi/utils';
import type { DataWithParameters } from './class-data-with-param';
import type { ElementEnvironment } from './class-element-environment';
import type { P } from './class-performance';
import type {
  BackgroundInfo,
  OriginStyle,
  RippleState,
  TextureBoundarySource,
} from './types';
import {
  defaultBackgroundInfo,
  defaultTextureBoundarySource,
} from './utils/data-default';
import { dog } from './utils/dog';
import { isNoneBackGroundColor, isNoneBackgroundImage } from './utils/tools';

/**
 * ## 渲染的 canvas 及其父级元素数据
 */
export class ElementMeta {
  /**
   *  ## 背景页面的数据
   */
  backgroundInfo: BackgroundInfo = defaultBackgroundInfo;

  /**
   * ## 纹理边界数据快照
   *
   * 集中父级样式的读取到这里，由低频回调刷新。
   * computeTextureBoundaries 每帧只读它，不再访问 DOM。
   */
  textureBoundarySource: TextureBoundarySource = defaultTextureBoundarySource;

  /**
   * ## 上一次的背景页面信息
   */
  lastBackgroundInfo: BackgroundInfo = defaultBackgroundInfo;

  /**  最原始的样式  */
  originStyle: OriginStyle;
  /**  上一次使用的样式  */
  lastUseStyle: OriginStyle;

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
    return this.options.darkMode ?? this._isDark ?? false;
  }

  /**
   * ## 设定环境检测暗黑模式值
   */
  set isDark(newValue: boolean) {
    this._isDark = Boolean(newValue);
  }
  /**
   * ## 当前的状态 （暗黑模式）
   */
  mediaQuery: MediaQueryList;

  /**
   * ## 父级元素的属性变化监听者
   */
  mutationObserver: null | MutationObserver = null;

  /**
   * ## 父级尺寸变化监听者
   */
  resizeObserver: null | ResizeObserver = null;

  /** 首次设定父级元素的样式大概率将触发父元素的尺寸变化，且不可避免，只能通过过滤来忽略本次的渐变 */
  isFirstChange: boolean = true;

  /** 设备像素比 */
  dpr: number;

  /**
   * ## 当前是否是脏状态
   *
   * 初始值为 `true`，保证第一次执行的时候能够正确的计算边界。
   *
   * 脏状态将重新获取元素的属性并重新计算边界
   */
  isDirty: boolean = true;

  /**
   *
   * @param options 用户设定数据
   * @param element canvas 元素 dom 节点
   * @param state
   */
  constructor(
    private readonly options: DataWithParameters,
    private readonly element: ElementEnvironment,
    private readonly state: StateManager<RippleState>,
    private readonly p: P,
  ) {
    if (dun) {
      this.p.tag();
    }
    this.dpr = this.element.dpr; // 获取设备像素比
    this.setCurrentSize(); //  设置当前的尺寸
    this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    this.setCanvasStyle(); /// 设置 canvas 的样式
    this.mediaQueryChange = this.mediaQueryChange.bind(this); // 防走丢
    this.observerMediaQueryChange(); // 监听媒体查询（主题的更替）
    // 想不明白为什么初始化之前还要放到 class-event-action 中
    this.originStyle = this.lastUseStyle = this.getUsedAllStyles();
    this.elementScrollObserveCallback =
      this.elementScrollObserveCallback.bind(this); // 更改回调方法的 this，显式指定并防止被篡改
    this.windowResizeCallback = this.windowResizeCallback.bind(this);
    this.initializeObserve(); // 初始化监听父级元素的属性变换（尺寸、样式）
    if (dun) {
      this.p.tag('初始化元素元数据');
    }
  }

  /**
   * ## 监听媒体模式的变化
   */
  private observerMediaQueryChange() {
    /// 暗黑模式查询
    this.isDark = this.mediaQuery.matches;
    // 下面的检测其实是没必要的，因为初始化的时候本身就会考虑当前的模式
    // this.canDispatchDarkChange(); // 初始化 isDark 值后需要立即更新
    this.mediaQuery.addEventListener('change', this.mediaQueryChange);
  }

  /**
   *  暗黑模式监听的事件
   * @param ev 事件
   */
  private mediaQueryChange(ev: MediaQueryListEvent) {
    if (dun) {
      dog('当前获取', ev, this);
    }
    this.isDark = ev.matches;
    this.canDispatchDarkChange();
  }

  /**
   * ## 是否可以触发暗黑更新
   */
  private canDispatchDarkChange() {
    if (this.options.darkMode === undefined) {
      this.state.dispatch({
        type: 'darkMode',
        payload: this.isDark,
      });
    }
  }

  /**
   * ## 初始化尺寸变化监听
   */
  private initializeObserve() {
    // 建立快照初值：复用构造时已读的 originStyle，且在 showCanvas 写 DOM 之前读取
    this.refreshTextureBoundarySource(this.originStyle);
    this.showCanvas(); /// 这里注释了隐藏
    this.elementPropertyObserve(); // 监听元素属性变化
    this.elementSizeObserve(); // 监听元素尺寸变化
    this.element?.parentNode?.addEventListener(
      'scroll',
      this.elementScrollObserveCallback,
    );
    // 窗口尺寸变化（fixed 定位下的容器尺寸来自 window 而非父元素）
    window.addEventListener('resize', this.windowResizeCallback);
  }

  /**
   * ## 集中刷新纹理边界快照
   *
   * 一次性读取父级样式与几何信息，真正把"读"收敛到低频回调里。
   * 顺序上先读样式再读几何量，中间不插入 DOM 写，避免读写交错强制回流。
   *
   * @param style 可选的已读样式。属性变化回调里 getUsedAllStyles() 已经读过
   * 这三个背景字段，传进来可省一次 getComputedStyle；几何量（scrollWidth /
   * offsetLeft 等）不在 OriginStyle 中，仍需在此读取。
   */
  refreshTextureBoundarySource(style?: OriginStyle) {
    const { parentNode } = this.element;
    const { backgroundSize, backgroundAttachment, backgroundPosition } =
      style ?? getComputedStyle(parentNode);
    const isFixed = backgroundAttachment === 'fixed';
    this.textureBoundarySource = {
      backgroundSize,
      backgroundAttachment,
      backgroundPosition,
      containerLeft: isFixed ? window.screenX : 0,
      containerTop: isFixed ? window.screenY : 0,
      // fixed 时容器取视口尺寸，否则取父元素的内容尺寸（scrollWidth/Height）
      containerWidth: isFixed ? window.innerWidth : parentNode.scrollWidth,
      containerHeight: isFixed ? window.innerHeight : parentNode.scrollHeight,
      parentOffsetLeft: parentNode.offsetLeft,
      parentOffsetTop: parentNode.offsetTop,
    };
  }

  /** 窗口尺寸变化回调：刷新快照并标脏，不改状态、不触发重绘 */
  private windowResizeCallback() {
    if (dun) {
      dog('窗口尺寸变化，刷新纹理边界快照');
    }
    this.refreshTextureBoundarySource();
    this.isDirty = true;
  }

  /**
   * ## 元素属性变化监听
   */
  private elementPropertyObserve() {
    const { options, element } = this;
    const { parentNode } = element;
    // 注册监听属性变化
    this.mutationObserver = new MutationObserver(mutations => {
      /**  变化值  */
      mutations.forEach(mutation => {
        if (mutation.target !== parentNode) return;
        if (mutation.type === 'attributes' && options.visible) {
          if (dun) {
            dog('父级元素的属性变更');
            dog('当前父级元素', parentNode);
            dog('当前属性监听者', this.mutationObserver);
            dog('当前尺寸变化监听者', this.resizeObserver);
            dog('当前执行的环境', this);
          }
          /**  上一次使用的值  */
          const lastStyleValues = Object.values(this.lastUseStyle ?? {});
          /**  现在的样式  */
          const currentStyle = this.getUsedAllStyles();
          /** 本次的样式值  */
          const currentStyleValues = Object.values(currentStyle);
          if (dun) {
            dog('当前获取到的实际值，该值可能不作为使用值被储存', currentStyle);
          }
          // 由于最后使用与原始备份的数据相同
          if (
            isEmptyArray(enArr.difference(lastStyleValues, currentStyleValues))
          ) {
            if (dun) {
              dog('新值与旧值相同');
            }
            return;
          }
          /**  当前没有背景图配置  */
          const isNoneImage = isNoneBackgroundImage(
            currentStyle.backgroundImage,
          );

          /**  当前没有背景色配置  */
          const isNoneColor = isNoneBackGroundColor(
            currentStyle.backgroundColor,
          );
          // 新值为空
          if (isNoneImage && isNoneColor) {
            if (dun) {
              dog('新值为空');
            }
            return;
          }
          if (dun) {
            dog('由于样式不同触发了真实的事件回调');
          }
          this.lastUseStyle = currentStyle; // 赋新值
          {
            // 复用刚读到的样式刷新快照，避免帧首再读 DOM
            this.refreshTextureBoundarySource(currentStyle);
            this.isDirty = true;
            // 放到消息订阅中触发事件
            // TODO ： 校验更改是否有误
            // this.showCanvas(); // 触发隐藏元素的
            this.state.dispatch({
              type: 'styleChange',
            });
          }
        }
      });
    });

    // 开始监听属性变化
    this.mutationObserver.observe(parentNode, {
      subtree: false, // 不监听子元素的变化
      attributes: true, // 监听属性的变化
      attributeFilter: ['class', 'style'], // 监听的属性
    });
  }

  /**
   * ## 元素尺寸发生变化监听
   */
  private elementSizeObserve() {
    const { parentNode } = this.element;
    // 监听尺寸变化
    this.resizeObserver = new ResizeObserver(entries => {
      entries.forEach(e => {
        // 非目标元素
        if (e.target !== parentNode) return;
        // 避免页面微变和子元素加载后页面的回流导致的重绘引起的微调
        if (dun) {
          dog('监听的父级元素发生了尺寸变化', entries);
        }
        if (this.isFirstChange) {
          this.isFirstChange = false;
          if (dun) {
            dog.warn('跳过本次重新加载');
          }
        } else {
          // 父元素几何尺寸是纹理边界的输入，先刷新快照再通知订阅方
          this.refreshTextureBoundarySource();
          this.isDirty = true;
          // 仅允许在 canvas 渲染时触发尺寸的监听计划
          this.state.dispatch({
            type: 'sizeChange',
          });
        }
      });
    });
    this.resizeObserver.observe(parentNode);
  }
  /**
   * ## 元素滚动触发监听
   * （写成箭头函数，保留方法的 this ）
   */
  elementScrollObserveCallback() {
    if (dun) {
      dog('父级元素出现了滚动');
    }
    // 这里需要搭配 fixed 背景的滚动，所以不做任何处理
    // this.isDirty = true;
  }

  /**
   * ## 隐藏背景
   *
   * 触发于
   * - 手动恢复背景 webGl 的显示
   * - 初始化时隐藏
   * - 父级样式属性发生变更的时候
   */
  showCanvas() {
    const { canvas } = this.element;
    this.options.visible = true;
    canvas.style.visibility = 'visible';
    if (dun) {
      dog('重写父级的行内样式');
    }
  }

  /**
   *  ## 获取父级元素的样式
   */
  getUsedAllStyles(): OriginStyle {
    const { parentNode } = this.element;
    const computedStyle = globalThis?.getComputedStyle(parentNode);
    const style = parentNode.style;
    return {
      inlineBackground: style.background,
      inlineBackgroundColor: style.backgroundColor,
      inlineBackgroundImage: style.backgroundImage,
      backgroundColor: computedStyle.backgroundColor,
      backgroundImage: computedStyle.backgroundImage,
      backgroundSize: computedStyle.backgroundSize,
      backgroundPosition: computedStyle.backgroundPosition,
      backgroundRepeat: computedStyle.backgroundRepeat,
      backgroundClip: computedStyle.backgroundClip,
      backgroundOrigin: computedStyle.backgroundOrigin,
      backgroundAttachment: computedStyle.backgroundAttachment,
      position: computedStyle.position,
      width: parseInt(computedStyle.width),
      height: parseInt(computedStyle.height),
    };
  }

  /**
   * 恢复背景样式
   *
   * 在使用过程中，可能会切换 webGL 的显隐状态，而手动处理背景的更替
   */
  hideCanvas() {
    const { canvas } = this.element;
    const { originStyle } = this;
    if (!originStyle) return; // 尚未设定保存的元素样式
    this.options.visible = false;
    canvas.style.visibility = 'hidden';
  }

  /**
   * ## 给 canvas 设置样式
   */
  private setCanvasStyle() {
    const { canvas } = this.element;
    this.setCanvasSize();
    // 给 canvas 元素赋值行内样式
    setStyle(canvas, {
      position: 'absolute',
      width: '100%',
      height: '100%',
      left: 0,
      top: 0,
      right: 0,
      bottom: 0,
      zIndex: -1,
      pointerEvents: 'none',
    });
  }

  /**
   * ## 防抖设置 Canvas 的尺寸
   */
  debounceSetCanvasSize = debounce(() => this.setCanvasSize(), 200);
  /**
   * ## 设置 Canvas 的尺寸
   */
  setCanvasSize() {
    const { canvas } = this.element;
    const { pixelWidth, pixelHeight } = this.backgroundInfo;
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  /**
   * ## 设置当前的尺寸
   */
  setCurrentSize() {
    let width: number, height: number;
    // 获取边界尺寸并保存，防止后续步骤多次重复获取该数据并解析
    const styles = globalThis.getComputedStyle(this.element.parentNode);
    width = parseInt(styles.width);
    height = parseInt(styles.height);
    /// 储存旧值进行使用
    if (this.backgroundInfo != defaultBackgroundInfo) {
      this.lastBackgroundInfo = this.backgroundInfo;
    }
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
   * ## 尺寸更改
   */
  sizeChange() {
    this.dpr = this.element.dpr;
    this.setCurrentSize(); // 更新当前的尺寸数值
    this.debounceSetCanvasSize(); // 更新 canvas 的尺寸
  }

  /**
   * ## 注销事件
   */
  destroy() {
    this.debounceSetCanvasSize.cancel();
    this.hideCanvas(); /// 恢复父级节点的背景样式
    this.mediaQuery?.removeEventListener('change', this.mediaQueryChange);

    // 移除父级元素的监听，防止内存泄露
    this.mutationObserver?.takeRecords();
    this.mutationObserver?.disconnect();
    this.mutationObserver = null;

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    this.element?.parentNode?.removeEventListener(
      'scroll',
      this.elementScrollObserveCallback,
    );
    window.removeEventListener('resize', this.windowResizeCallback);
  }
}
