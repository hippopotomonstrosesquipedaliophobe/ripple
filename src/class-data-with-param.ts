/**
 * @module @vvi/class-param
 * @file class-data-with-param.ts
 * @description 参数类。该类的优先级最高，与环境值无关
 * @author MrMudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ MrMudBean
 * @since 2026-01-22 02:40
 * @version 2.0.0-alpha.0
 * @lastModified 2026-12-15 10:57
 */

import { isArray, isBoolean, isString, isUndefined } from '@vvi/is';
import type { P } from './class-performance';
import type {
  DrawImageKind,
  ImageCrossOrigin,
  RippleImgUrl,
  RipplesOptions,
} from './types';
import { defaultData } from './utils/data-default';
import { dog } from './utils/dog';

/**
 * ## 传入参数或其他使用数据
 *
 * 作为最低级的数据类，在其他类中提供当前可供用户操控的变量
 */
export class DataWithParameters {
  // ++++++++++++++++++++++ 》〉》〉》〉》 配置数据 ++++++++++++++++++++++

  /** 第一次加载 */
  firstRun: boolean = true;

  // 被遮盖的实际上一次执行的状态
  private _lastRunningState: boolean = false;

  /**  上一次执行渲染状态  */
  get lastRunningState(): boolean {
    return this._lastRunningState;
  }

  /** 动画执行快慢的节奏，值越大，执行越快。默认值 18 */
  readonly drawProgressStep = 18;
  /** 第一次加载时的步长 */
  readonly firstDrawProgressStep = 12;
  /**  canvas 的显隐  */
  visible: boolean = false;

  /** 初始化设定值，该值由用户设置，但不可修改 */
  readonly loadingBackgroundColor: [string, string];

  // ++++++++++++++++++++++ 配置数据 《〈《〈《〈《 ++++++++++++++++++++++

  // ++++++++++++++++++++++ 》〉》〉》〉》 用户控制变量 ++++++++++++++++++++++
  // 这些变量通过 Ripple 类的 set 方法设定

  /**  倍级触发光标事件（值）  */
  private _accelerating: number = defaultData.accelerating;
  /**  倍级触发光标事件  */
  set accelerating(value: number) {
    if (value > 100 || value < 2) return;
    this._accelerating = value;
  }
  /** 倍级触发光标事件  */
  get accelerating(): number {
    return this._accelerating;
  }

  /**  是否与鼠标互动（值）  */
  private _interactive: boolean = defaultData.interactive;
  /**  是否与鼠标互动  */
  set interactive(value: boolean) {
    if (!isBoolean(value)) return;
    this._interactive = value;
  }
  /**  是否与鼠标交互 */
  get interactive(): boolean {
    return this._interactive;
  }
  /**  分辨率（值）  */
  private _resolution: number = defaultData.resolution;
  /**
   * ##分辨率
   * 纹理的尺寸，该项目中该值为纹理的宽和高
   */
  set resolution(value: number) {
    if (!Number.isInteger(value) || value < 100 || value > 550) return;
    this._resolution = value;
  }
  /**
   * 纹理的尺寸，该项目中该值为纹理的宽和高
   */
  get resolution(): number {
    return this._resolution;
  }

  /**   扰动系数 （值） */
  private _perturbation: number = defaultData.perturbation;
  /**
   * ##扰动系数
   * 取值范围 `0.01 - 1`。 缺省 `0.01`
   */
  set perturbation(value: number) {
    if (value < 0.0001 || value > 1) return;
    this._perturbation = value;
  }
  /**  扰动系数 */
  get perturbation(): number {
    return this._perturbation;
  }

  /**  扩散半径（值）  */
  private _dropRadius: number = defaultData.dropRadius;

  /**
   * ##  扩散半径
   * 缺省为 `20`
   */
  set dropRadius(value: number) {
    if (!isFinite(value) || value < 10) return;
    this._dropRadius = value;
  }
  /**  扩散半径 */
  get dropRadius(): number {
    return this._dropRadius;
  }

  /**  传入的背景图片  */
  imgUrl: RippleImgUrl = defaultData.imgUrl;

  /**  闲置波动 （值） */
  _idleFluctuations: boolean = defaultData.idleFluctuations;
  /**  闲置波动  */
  set idleFluctuations(value: boolean) {
    if (!isBoolean(value)) return;
    this._idleFluctuations = value;
  }
  /**
   * ## 闲置波动
   */
  get idleFluctuations(): boolean {
    return this._idleFluctuations;
  }
  /**  雨滴落下的时间间隔（值）  */
  private _raindropsTimeInterval: number = defaultData.raindropsTimeInterval;

  /**  雨滴落下的时间间隔  */
  set raindropsTimeInterval(value: number) {
    if (value < 10 || value > 12000) return;
    this._raindropsTimeInterval = value;
  }
  /**
   * 雨滴落下的时间间隔
   */
  get raindropsTimeInterval(): number {
    return this._raindropsTimeInterval;
  }

  /**  crossOrigin  （是否跨域） */
  crossOrigin: ImageCrossOrigin = 'no-cors';

  /**  当前执行的状态  */
  private running: boolean = false;

  /**  当前执行的状态  */
  set playingState(value: boolean) {
    this.running = Boolean(value ?? true);
  }
  /**
   * 当前执行的状态
   */
  get playingState(): boolean {
    return this.running;
  }
  /**  当前时候为暗黑模式  */
  private _darkMode: boolean | undefined = undefined;

  /**  当前时候为暗黑模式  */
  get darkMode() {
    return this._darkMode;
  }
  /**  当前时候为暗黑模式  */
  set darkMode(value: boolean | undefined) {
    if (dun) {
      dog('设置参数的暗黑模式', value);
    }
    this._darkMode = isUndefined(value) ? undefined : Boolean(value);
  }

  /** 当前的背景图模式 */
  imageKind: DrawImageKind | 'unset' = 'unset';

  // ++++++++++++++++++++++ 用户控制变量 《〈《〈《〈《 ++++++++++++++++++++++

  /**
   * 构建使用参数的数据
   * @param p  - 性能机器
   * @param _options 初始化传入参数
   *
   * 参数在算法中的作用：
   * - `resolution` - 波纹纹理的变长：决定模拟网格和 delta = 1 / resolution
   * - `perturbation` - 高度场坡度对背景采样的扰动强度。取值范围 `0.01 - 1`。 缺省 `0.01`
   * - `dropRadius` - 水滴半径。扩散半径，缺省为 `20`
   * - `raindropsTimeInterval` -  雨滴落下的时间间隔，单位为 ms，缺省为 `3600`
   * - `idleFluctuations` - 闲置波动，缺省为 `true`
   * - `interactive` - 是否与鼠标交互，缺省为 `true
   * - `playingState` - 当前执行的状态，缺省为 `true`
   * - `imgUrl` - 传入的背景图片，缺省为 `undefined`
   * - `crossOrigin` - 是否跨域，缺省为 `no-cors`
   * - `darkMode` - 当前时候为暗黑模式，缺省为 `undefined`
   */
  constructor(
    private p: P,
    _options?: RipplesOptions,
  ) {
    const options = {
      ...defaultData,
      ..._options,
    };
    if (dun) {
      this.p.tag();
    }
    this.perturbation = options.perturbation;
    this.resolution = options.resolution;
    this.raindropsTimeInterval = options.raindropsTimeInterval;
    this.accelerating = options.accelerating;
    this.interactive = options.interactive;
    this.dropRadius = options.dropRadius;
    this.imgUrl = options.imgUrl;
    this.idleFluctuations = options.idleFluctuations;
    this.running = Boolean(options.playingState ?? true);
    this.crossOrigin = options.crossOrigin;
    this.darkMode = options.darkMode;
    this.loadingBackgroundColor = this.getLoadingBg(
      options.loadingBackgroundColor,
    );
    if (dun) {
      this.p.tag('初始化参数');
    }
    // {
    //   // 这一行为什么没有在初始化的时候配置而是在这里？？？我也不太清楚
    //   if (this.playingState) {
    //     // 插件初始化成功 // ? 什么插件？什么鬼注释
    //     this.visible = true;
    //     this.playingState = true;
    //   }
    // }
  }

  /**
   * ## 切换最后一次执行的状态
   */
  toggleLastRunningState() {
    this._lastRunningState = !this._lastRunningState;
  }

  /**
   * ## 获取初始化背景值
   * @param _v 初始化的值
   */
  private getLoadingBg(
    _v?: string | [string] | [string, string],
  ): [string, string] {
    if (isArray(_v)) {
      const len = _v.length;
      if (len === 1) {
        const color = _v[0];
        return [color, color];
      } else if (len === 2) {
        return [..._v];
      }
    } else if (isString(_v)) {
      return [_v, _v];
    }
    return ['#00000000', '#00000000'];
  }
}
