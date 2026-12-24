/**
 * @module @vvi/ripple/class-performance
 * @file class-performance.ts
 * @description _
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-12 15:06
 * @version 2.0.0
 * @lastModified 2026-12-24 22:54
 */

export type State = 0 | 1 | 2 | 3;

/**
 * # 性能和时间
 */
export class P {
  /** 开始时间 */
  start: number = performance.now();
  /** 计算器 */
  counter: number = 0;
  /**
   * ## 当前的状态
   * - 0 未开始
   * - 1 校验背景模式
   * - 2 暂停
   * - 3 结束
   */
  state: State = 0;
  /** 帧率 */
  fps: number = 0;
  /** 帧率间隔 */
  fpsInterval: number = 1000 / 60;
  /** 上一次时间 */
  last: number = performance.now();
  /** 当前时间 */
  now: number = 0;
  /** 时间差 */
  elapsed: number = 0;

  /** 本次执行的列表 */
  history: {
    list: {
      /** 执行的时间 */
      time: number;
      /** 执行的项目名称 */
      message: string;
    }[];
    /** 开始的时间 */
    start: number;
    /** 结束的时间 */
    end: number;
    /** 执行的时长 */
    duration: number;
  } = {
    list: [],
    start: 0,
    end: 0,
    duration: 0,
  };

  /** 临时储存时间 */
  private template: number[] = [];
  /** 标记为正在计时 */
  private tagRun: boolean = false;
  /**
   * ## 重置时间
   * 作为每次执行的开始，重置时间
   */
  reset() {
    if (dun) {
      const list = this.history.list;
      /// 基本上除了更新默认的背景或者说是在动画的开始和结束，其他的都是低耗时的执行动作
      // 所有当前最应该做的优化就是初始化和构建新的背景图时触发的高耗时
      if (list.length > 1 && list[list.length - 1].time > 0.5) {
        console.log('-------');
        this.history.list.forEach(e => {
          const msg = `${e.message} : ${e.time}`;
          if (e.time > 5) {
            console.error(msg);
          } else if (e.time > 2) {
            console.warn(msg);
          } else console.log(msg);
        });
        console.log('++++++');
      }
    }
    const now = performance.now();
    this.now = now;
    this.history = {
      list: [],
      start: now,
      end: 0,
      duration: 0,
    };
    this.template = [];
    this.tagRun = false;
  }

  /**
   * ## 标记
   * @param msg - 消息，如果当前又该参数，则默认为执行的开始，否则则认为是执行的结束
   */
  tag(msg?: string) {
    // 标记初始
    if (!msg) {
      if (this.tagRun) {
        this.template.push(this.now);
      }
      this.tagRun = true;
      this.now = performance.now();
      return;
    }
    this.last = this.tagRun ? this.now : this.template.pop() || 0;
    this.now = performance.now();
    this.elapsed = this.now - this.last;
    this.history.list.push({
      time: this.elapsed,
      message: msg,
    });
    this.tagRun = false;
  }

  /**
   * 结束本次标记
   */
  end() {
    this.history.end = this.now = performance.now();
    this.history.duration = this.history.end - this.history.start;
    this.history.list.push({
      time: this.history.duration,
      message: '本次动画执行完毕',
    });
    if (dun) {
      if (this.template.length > 0) {
        console.warn('执行某处未正确标记结束');
      }
    }
  }
}
