/**
 * @module @vvi/ripple/class-state
 * @file class-state-store.ts
 * @description 状态管理
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-17 11:42
 * @version 2.0.0
 * @lastModified 2026-12-20 10:13
 */

import { loggerMiddleware, StateManager, type ReducerAction } from '@vvi/state';
import type { BuildBackgroundTexture } from './background-texture/index';
import type { DataWithParameters } from './class-data-with-param';
import type { ElementMeta } from './class-element-meta';
import type { EventAction } from './class-event-action';
import type { P } from './class-performance';
import type { RippleGl } from './class-webgl';
import type { RipplesOptions, RippleState } from './types';
import { dog } from './utils/dog';

/**
 *
 */
export class StateStore {
  /** 状态管理 */

  state: StateManager<RippleState>;
  /**
   *
   */
  constructor(
    private options: DataWithParameters,
    private p: P,
  ) {
    this.reducer = this.reducer.bind(this);
    this.state = this.initialState(); // 状态管理初始化
  }

  /**
   * ## 初始化数据
   */
  private initialState() {
    if (dun) {
      this.p.tag();
    }
    // 实际上，被监听的那些属性并没有被注入到初始化对象上，可能是 babel 使用转义时显式的将属性的描述符 enumerable 设定成了 false（默认值就是 false）
    const initData = {
      ...this.options,
      sizeChange: 0,
      styleChange: 0,
      dprChange: 0,
    } as unknown as RippleState;

    const store = new StateManager(this.reducer, initData, {
      middleware: dun ? [loggerMiddleware] : [],
      afterDispatch(action, state) {
        if (dun) {
          dog.type = !1;
          dog.warn('执行', action, state);
          dog.type = !0;
        }
      },
    });
    if (dun) {
      this.p.tag('初始化数仓');
    }
    return store;
  }

  /**
   * # # 数据更新
   */
  private reducer(
    state: RippleState,
    action: ReducerAction<RippleState>,
  ): RippleState {
    if (dun) {
      dog.type = true;
      dog('数据更新', action, state, this);
      dog.type = true;
    }
    switch (action.type) {
      case 'sizeChange':
      case 'styleChange':
      case 'dprChange':
        return {
          ...state,
          [action.type]: (this.state.getState()?.[action.type] || 0) + 1,
        };
      case 'darkMode':
      case 'imgUrl':
      case 'resolution':
      case 'dropRadius':
      case 'perturbation':
      case 'interactive':
      case 'accelerating':
      case 'crossOrigin':
      case 'playingState':
      case 'raindropsTimeInterval':
      case 'idleFluctuations':
      default:
        return { ...state, [action.type]: action.payload };
    }
  }

  /**
   * # 订阅数据
   */
  subscribe(
    bbg: BuildBackgroundTexture,
    elementMeta: ElementMeta,
    gl: RippleGl,
    eventAction: EventAction,
  ) {
    const sizeChange = () => {
      elementMeta.sizeChange();
    };
    this.state.subscribe({
      imgUrl: newValue => {
        if (dun) {
          dog('哇。订阅消息来的数据耶', newValue);
        }
        this.options.imageKind = 'unset';
        bbg.load();
      },
      // 用户设定的暗黑模式立即通知
      darkMode: newValue => {
        if (dun) {
          dog('哇。订阅消息来的数据耶', newValue);
        }
        // 只有在允许渐变且当前绘制下一个位默认背景时才允许立即添加透明纹理
        if (!bbg.forbiddenRunSide() && bbg.is()) {
          bbg.loadDefault();
        }
      },
      /** 尺寸发生变化 */
      sizeChange: () => {
        if (dun) {
          dog('哇。订阅消息来的数据耶', '！这次居然是父级元素的尺寸发生了变化');
        }
        sizeChange();
        eventAction.reloadBackground();
      },
      /** 父级元素的样式发生变化 */
      styleChange: () => {
        if (dun) {
          dog('哇。订阅消息来的数据耶', '！这次居然是父级元素的样式发生了变化');
        }
        sizeChange();
        eventAction.reloadBackground();
      },
      /** 设备像素比发生变化 */
      dprChange: () => {
        if (dun) {
          dog('哇。订阅消息来的数据耶', '！这次是设备像素比发生了变化');
        }
        // 顺序：renderData 已更新 dpr 与像素尺寸；这里先重建圆点纹理，再重载背景
        bbg.dprChange();
        eventAction.reloadBackground();
      },
      playingState: newValue => {
        if (dun) {
          dog('哇，订阅来消息了耶！', 'playingState:', newValue);
        }
        if (newValue) {
          eventAction.reloadBackground();
        }
      },
      /** 波纹分辨率变化：重建纹理 / FBO 并同步 delta */
      resolution: () => {
        if (dun) {
          dog('哇。订阅消息来的数据耶', '！这次是波纹分辨率发生了变化');
        }
        // 不直接用订阅值：set() dispatch 的是未校验的原始值，
        // 非法值会被 RippleParam 拒绝，resolutionChange 内部读取校验后的 options.resolution
        gl.resolutionChange();
      },
    });
  }
  /** 设置新值 */
  set(
    options: DataWithParameters,
    property: keyof RipplesOptions,
    value: unknown,
  ) {
    if (dun) {
      dog.type = !1;
      dog('设置属性', property);
    }
    // 该属性不允许被重新赋值
    if (property === 'loadingBackgroundColor') {
      return;
    }

    options[property] = value as never;

    // 数仓更新
    this.state.dispatch({
      type: property,
      // 这里需要是经过 `param` 处理过的值，会过滤和校验值
      payload: options[property],
    });
    if (dun) {
      dog('已通知家属');
      dog.type = !0;
    }
  }
}
