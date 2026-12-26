/**
 * @module @vvi/class-element-html-meta
 * @file class-element-meta.ts
 * @description 构建元素节点数据。该类是在环境基类和参数共同控制下进行调控数据
 * @author MrMudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ MrMudBean
 * @since 2026-01-21 21:32
 * @version 2.0.0-alpha.0
 * @lastModified 2026-12-26 11:57
 */

import { setStyle } from '@vvi/browser';
import { isEmptyArray } from '@vvi/is';
import { debounce, enArr } from '@vvi/utils';
import type { DataWithParameters } from './class-data-with-param';
import type { ElementEnvironment } from './class-element-environment';
import type { P } from './class-performance';
import type { RenderData } from './class-render-data';
import { type StateStore } from './class-state-store';
import type { OriginStyle } from './types';
import { defaultBackgroundInfo } from './utils/data-default';
import { dog } from './utils/dog';
import { isNoneBackGroundColor, isNoneBackgroundImage } from './utils/tools';

/**
 * ## 渲染的 canvas 及其父级元素数据
 */
export class ElementMeta {
  /**  最原始的样式  */
  originStyle!: OriginStyle;
  /**  上一次使用的样式  */
  lastUseStyle!: OriginStyle;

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

  /**
   * ## 设备像素比变化监听（resolution media query）
   *
   * 浏览器没有 devicePixelRatio 的 change 事件，每次触发后需按新 dpr 重新注册。
   */
  private dprMediaQuery: MediaQueryList | null = null;

  /** 首次设定父级元素的样式大概率将触发父元素的尺寸变化，且不可避免，只能通过过滤来忽略本次的渐变 */
  isFirstChange: boolean = true;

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
   * @param renderData - 渲染数据
   * @param element canvas 元素 dom 节点
   * @param state - 状态
   * @param p - 性能测试
   */
  constructor(
    private readonly options: DataWithParameters,
    private readonly renderData: RenderData,
    private readonly element: ElementEnvironment,
    private readonly state: StateStore,
    private readonly p: P,
  ) {
    if (dun) {
      this.p.tag();
    }
    this.mediaQueryChange = this.mediaQueryChange.bind(this); // 防走丢
    this.elementScrollObserveCallback =
      this.elementScrollObserveCallback.bind(this);
    this.windowResizeCallback = this.windowResizeCallback.bind(this);
    this.dprChangeCallback = this.dprChangeCallback.bind(this);
    this.setCanvasStyle = this.setCanvasStyle.bind(this);
    this.initializeObserve = this.initializeObserve.bind(this);

    this.setCurrentSize(); //  设置当前的尺寸
    this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    if (dun) {
      this.p.tag('初始化元素元数据');
    }
  }

  /**
   * ## 监听媒体模式的变化
   */
  private observerMediaQueryChange() {
    this.setIsDark(this.mediaQuery.matches); /// （初始化）暗黑模式查询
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
    this.setIsDark(ev.matches);
    this.canDispatchDarkChange();
  }

  /**
   * ## 是否可以触发暗黑更新
   */
  private canDispatchDarkChange() {
    if (this.options.darkMode === undefined) {
      this.state.state.dispatch({
        type: 'darkMode',
        payload: this.renderData.isDark,
      });
    }
  }

  /**
   * ## 设置新的暗黑模式的值
   */
  private setIsDark(value: boolean) {
    this.renderData.isDark = this.options.darkMode ?? value;
  }

  /**
   * ## 初始化尺寸变化监听
   */
  initializeObserve() {
    this.observerMediaQueryChange(); // 监听媒体查询（主题的更替）
    // 想不明白为什么初始化之前还要放到 class-event-action 中
    this.originStyle = this.lastUseStyle = this.getUsedAllStyles();

    // 建立快照初值：复用构造时已读的 originStyle，且在 showCanvas 写 DOM 之前读取
    this.refreshTextureBoundarySource(this.originStyle);
    this.refreshPointerRect();
    this.showCanvas(); /// 这里注释了隐藏
    this.elementPropertyObserve(); // 监听元素属性变化
    this.elementSizeObserve(); // 监听元素尺寸变化
    // 用捕获阶段监听页面内所有滚动（fixed 背景偏移随任意祖先滚动变化）
    window.addEventListener('scroll', this.elementScrollObserveCallback, true);
    // 窗口尺寸变化（fixed 定位下的容器尺寸来自 window 而非父元素）
    window.addEventListener('resize', this.windowResizeCallback);
    this.observeDprChange();
  }

  /**
   * ## 注册设备像素比变化监听
   *
   * 用 `(resolution: <dpr>dppx)` 媒体查询捕捉跨屏拖动、浏览器缩放等 dpr 变化。
   * 该查询是一次性的：触发后条件不再匹配，必须用新的 dpr 重新注册。
   */
  private observeDprChange() {
    const dpr = window.devicePixelRatio || 1;
    this.dprMediaQuery = window.matchMedia(`(resolution: ${dpr}dppx)`);
    this.dprMediaQuery.addEventListener('change', this.dprChangeCallback);
  }

  /** dpr 变化回调：重新注册监听并触发更新链路 */
  private dprChangeCallback() {
    this.dprMediaQuery?.removeEventListener('change', this.dprChangeCallback);
    this.observeDprChange();
    // 生效 dpr 经过 clamp/round，原始 dpr 变化但生效值可能未变（如 1.5 -> 1.6 均取 2）
    if (this.renderData.getCurrentDpr() === this.renderData.dpr) return;
    if (dun) {
      dog('设备像素比变化', window.devicePixelRatio);
    }
    this.dprChange();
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
    // fixed 背景以视口为定位基准，而 canvas 覆盖在父元素上：
    // 需减去父元素相对视口的偏移，把背景坐标换算到 canvas 坐标系
    const rect = isFixed ? parentNode.getBoundingClientRect() : null;
    this.renderData.textureBoundarySource = {
      backgroundSize,
      backgroundAttachment,
      backgroundPosition,
      containerLeft: rect ? -rect.left : 0,
      containerTop: rect ? -rect.top : 0,
      // fixed 时容器取视口尺寸，否则取父元素的内容尺寸（scrollWidth/Height）
      containerWidth: isFixed ? window.innerWidth : parentNode.scrollWidth,
      containerHeight: isFixed ? window.innerHeight : parentNode.scrollHeight,
      parentOffsetLeft: parentNode.offsetLeft,
      parentOffsetTop: parentNode.offsetTop,
    };
  }

  /**
   * ## 父元素相对视口的位置与边框宽度快照
   *
   * 供 EventAction.dropAtPointer 把 pointer.clientX/Y 换算到 canvas 坐标。
   * 在低频回调中刷新，避免每次 mousemove（还要乘以 accelerating 倍）读 DOM。
   */
  pointerRect: {
    left: number;
    top: number;
    borderLeft: number;
    borderTop: number;
  } = { left: 0, top: 0, borderLeft: 0, borderTop: 0 };

  /** 刷新父元素视口偏移与边框宽度 */
  refreshPointerRect() {
    const { parentNode } = this.element;
    const style = getComputedStyle(parentNode);
    const rect = parentNode.getBoundingClientRect();
    this.pointerRect = {
      left: rect.left,
      top: rect.top,
      borderLeft: parseInt(style.borderLeftWidth) || 0,
      borderTop: parseInt(style.borderTopWidth) || 0,
    };
  }

  /** 滚动只改变父元素相对视口的位置，边框宽度不变 */
  refreshPointerRectOnScroll() {
    const rect = this.element.parentNode.getBoundingClientRect();
    this.pointerRect.left = rect.left;
    this.pointerRect.top = rect.top;
  }

  /** 窗口尺寸变化回调：刷新快照并标脏，不改状态、不触发重绘 */
  private windowResizeCallback() {
    if (dun) {
      dog('窗口尺寸变化，刷新纹理边界快照');
    }
    this.refreshPointerRect();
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
        // 边框变化不参与背景样式比对，但会影响 pointer 坐标换算，需同步刷新
        this.refreshPointerRect();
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
            this.state.state.dispatch({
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
          dog.type = false;
          dog('监听的父级元素发生了尺寸变化', entries);
        }
        if (this.isFirstChange) {
          this.isFirstChange = false;
          if (dun) {
            dog.warn('跳过本次重新加载');
          }
        } else {
          // 父元素几何尺寸是纹理边界的输入，先刷新快照再通知订阅方
          this.refreshPointerRect();
          this.refreshTextureBoundarySource();
          this.isDirty = true;
          // 仅允许在 canvas 渲染时触发尺寸的监听计划
          this.state.state.dispatch({
            type: 'sizeChange',
          });
        }
      });
    });
    this.resizeObserver.observe(parentNode);
  }
  /**
   * ## 元素滚动触发监听
   *
   * 仅 fixed 背景下需要刷新快照并标脏：此时父元素相对视口的偏移随滚动改变，
   * 而背景本身固定在视口。普通 scroll 背景与父元素同步滚动，无需处理。
   */
  elementScrollObserveCallback() {
    // 滚动改变父元素相对视口的位置，需同步 pointer 换算基准
    this.refreshPointerRectOnScroll();
    if (
      this.renderData.textureBoundarySource.backgroundAttachment !== 'fixed'
    ) {
      return;
    }
    if (dun) {
      dog('fixed 背景下出现滚动，刷新纹理边界快照');
    }
    this.refreshTextureBoundarySource();
    this.isDirty = true;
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
    if (dun) {
      dog.type = false;
    }
    this.options.visible = true;
    canvas.style.visibility = 'visible';

    if (dun) {
      dog('重写父级的行内样式');
      dog.type = true;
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
  setCanvasStyle() {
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
    const { element, renderData } = this;
    const { canvas } = element;
    const { pixelWidth, pixelHeight } = renderData.backgroundInfo;
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  /**
   * ## 设置当前的尺寸
   */
  setCurrentSize() {
    const { renderData } = this;
    let width: number, height: number;
    // 获取边界尺寸并保存，防止后续步骤多次重复获取该数据并解析
    const styles = globalThis.getComputedStyle(this.element.parentNode);
    width = parseInt(styles.width);
    height = parseInt(styles.height);
    /// 储存旧值进行使用
    if (renderData.backgroundInfo != defaultBackgroundInfo) {
      renderData.lastBackgroundInfo = renderData.backgroundInfo;
    }
    renderData.setSize(width, height);
  }

  /**
   * ## 尺寸更改
   */
  sizeChange() {
    this.setCurrentSize(); // 更新当前的尺寸数值
    this.debounceSetCanvasSize(); // 更新 canvas 的尺寸
  }

  /**
   * ## dpr 更改
   *
   * 更新渲染数据的 dpr 与像素尺寸、同步 canvas backing store，
   * 再由状态订阅链重建圆点纹理与背景。
   */
  dprChange() {
    this.renderData.dprChange();
    this.debounceSetCanvasSize();
    this.state.state.dispatch({ type: 'dprChange' });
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

    window.removeEventListener(
      'scroll',
      this.elementScrollObserveCallback,
      true,
    );
    window.removeEventListener('resize', this.windowResizeCallback);
    this.dprMediaQuery?.removeEventListener('change', this.dprChangeCallback);
    this.dprMediaQuery = null;
  }
}
