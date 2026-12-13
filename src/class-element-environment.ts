/**
 * @module @vvi/class-element-environment.ts
 * @file class-element-environment.ts
 * @description 元素环境值，该类为程序中仅次于 `class-param` 的基类
 * @author MrMudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ MrMudBean
 * @since 2026-01-26 01:24
 * @version 2.0.0-alpha.0
 * @lastModified 2026-12-12 20:49
 */

import { isNaN, isNull, isNumber } from '@vvi/is';
import type { P } from './class-performance';
import { MaxDpr, MinDpr } from './utils/data-default';
import { dog } from './utils/dog';

/**
 * ## 执行环境校验并初始化 WebGl
 */
export class ElementEnvironment {
  /** 父级节点 */
  parentNode: HTMLElement;

  /** webGl 上下文 */
  gl: WebGLRenderingContext;

  /** ## webGL 扩展 */
  readonly glExtensions: { [x: string]: any | null };

  /** 配置 */
  readonly config: {
    type: number;
    linearSupport: boolean;
    extensions: string[];
    arrayType: Float32ArrayConstructor | null;
  };

  /** 屏幕分辨率 */
  private _dpr: number;

  /**
   * # 设备分辨率
   */
  get dpr(): number {
    return this._dpr;
  }

  /**
   *
   * @param canvas 画布元素
   */
  constructor(
    public readonly canvas: HTMLCanvasElement,
    private p: P,
  ) {
    this.parentNode = canvas.parentElement ?? globalThis?.document?.body;
    if (!this.parentNode) {
      throw new Error('未捕获到 canvas 的父级节点元素');
    }
    if (dun) {
      this.p.tag();
    }
    this._dpr = this.getCurrentDpr(); // 初始化设备像素比
    const gl: WebGLRenderingContext | null = this.canvas.getContext('webgl');
    /**  浏览器不支持 WebGL  */
    if (isNull(gl)) {
      throw new Error('当前浏览器不支持 WebGL');
    }
    this.gl = gl;
    this.glExtensions = this.initializeExtensions();
    /**
     *  如果不支持浮点扩展，我们可以提前退出
     *  波纹状态保存连续、可正可负的数值
     * - `r` - 通道保存高度
     * - `g` - 通道保存速度
     * - `b` - 通道保存衰减
     * - `a` - 通道保存时间
     */
    if (this.glExtensions?.OES_texture_float)
      this.config = this.initializeConfig();
    else {
      const msg = '初始化配置出现问题，当前环境不支持 WebGl 渲染';
      if (dun) dog.error(msg);
      throw new Error(msg);
    }
    if (dun) {
      this.p.tag('初始化元素环境');
    }
  }
  /**
   * ## 初始化 extensions  
   *
   */
  private initializeExtensions() {
    const result = Object.fromEntries(
      [
        'OES_texture_float',
        'OES_texture_half_float',
        'OES_texture_float_linear',
        'OES_texture_half_float_linear',
      ].reduce((previousValue: [string, any | null][], currentName) => {
        const currentExtension = this.gl.getExtension(currentName);
        if (currentExtension)
          previousValue.push([currentName, currentExtension]);
        return previousValue;
      }, []),
    );

    return result;
  }
  /**
   * ## 执行的配置数据
   * 该方法**并不总是能如期执行**：
   *  - 设备不支持构建 webGl 环境时将抛出错误
   *
   *  创建一个 `32 x 32` 测试纹理和 Framebuffer ，检测 `FLOAT` 或 `HALE_FLOAT_OES` 是否能作为颜色附件
   */
  private initializeConfig() {
    /**  配置  */
    const configs = [];
    const { gl, glExtensions } = this;

    configs.push(this.createConfig('float', gl.FLOAT, Float32Array));
    /**
     * 数组类型应该是 Uint16Array，但至少在 iOS 上会中断。在这种情况下，我们
     * 只需使用 data=null 而不是 data=new Uint16Array（...） 初始化纹理即可。
     * 这使得初始化速度稍慢，但仍然可以忽略不计。
     */
    if (glExtensions.OES_texture_half_float) {
      configs.push(
        this.createConfig(
          'half_float',
          glExtensions.OES_texture_half_float.HALF_FLOAT_OES,
          null,
        ),
      );
    }
    /**
     * 这里生成的纹理和帧缓冲区是无用的，但它们是必要的，以便我们可以检查
     * 是否支持某些扩展。
     *
     * 但是这里的资源在检测完毕后并没有删除，也没有保存到成员字段中，因此之后已经无法访问，这两个对象应当在检测结束后立即删除并解绑
     */
    /** 纹理   */
    const texture = gl.createTexture();
    /**  数据流  */
    const framebuffer = gl.createFramebuffer();

    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.bindTexture(gl.TEXTURE_2D, texture);

    /** 纹理过滤器 */
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    /**  检测每一个纹理的支持情况  */
    let config = null;

    for (let i = 0; i < configs.length; i++) {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        32,
        32,
        0,
        gl.RGBA,
        configs[i].type,
        null,
      );

      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        texture,
        0,
      );
      /** 检测当前的状态 */
      if (
        gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
      ) {
        config = configs[i];
        break;
      }
    }

    if (config === null) throw new Error('没有支持的 WebGl 环境');

    // 设置参数、textImage2D、framebufferTexture2D、checkFramebufferStatus
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    /** 检测资源的释放。否则每一次初始化都泄漏一点 */
    gl.deleteFramebuffer(framebuffer);
    gl.deleteTexture(texture);
    return config;
  }

  /**
   * ## 创建配置数据
   * @param type 构建类型
   * @param glType gl 类型
   * @param arrayType 构建数组类型
   */
  private createConfig(
    type: string,
    glType: number,
    arrayType: Float32ArrayConstructor | null,
  ) {
    /**   webGL 扩展名  */
    const name = 'OES_texture_' + type;
    /**  webGL 扩展名  */
    const nameLinear = name + '_linear';
    /**  是否支持线性过滤  */
    const linearSupport = nameLinear in this.glExtensions;

    return {
      type: glType,
      linearSupport,
      arrayType,
      extensions: linearSupport ? [name, nameLinear] : [name],
    };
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
   * # 当尺寸变化
   */
  sizeChange() {
    this._dpr = this.getCurrentDpr();
  }
}
