/**
 * @module @vvi/class-webgl
 * @file class-webgl.ts
 * @description 构建 webGl
 * @author MrMudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ MrMudBean
 * @since 2026-01-22 02:44
 * @version 2.0.0-alpha.0
 * @lastModified 2026-12-26 11:42
 */

import { isNull, isZero } from '@vvi/is';
import type { DataWithParameters } from './class-data-with-param';
import type { ElementEnvironment } from './class-element-environment';
import type { P } from './class-performance';
import type { RenderData } from './class-render-data';
import type { Program, Textures } from './types';
import { dog } from './utils/dog';
import {
  dropProgramFragmentSource,
  renderProgramFragmentSource,
  renderVertexSource,
  updateProgramFragmentSource,
  vertexShader,
} from './utils/gl-source';

/**
 * 顶点着色器中 `attribute vec2 vertex` 的统一 location。
 *
 * WebGL 规范不保证唯一 attribute 一定被分配到 0；必须在 linkProgram 之前
 * 用 bindAttribLocation 显式绑定，drawQuad 的 vertexAttribPointer 才能安全地写 0。
 */
const VERTEX_ATTRIB_LOCATION = 0;

/**
 * ## webGl
 */
export class RippleGl {
  /** WebGl 上下文 */
  readonly gl: WebGLRenderingContext;
  /**
   * ## 渲染数据流
   * 该值在 init 中进行初始化
   */
  quad: WebGLBuffer = null as never;
  /**  渲染程序  */
  renderProgram!: Program;
  /**
   * ## [着色器](https://developer.mozilla.org/zh-CN/docs/Web/API/WebGLProgram)
   *
   *  该值于初始化着色器时初始化  */
  dropProgram!: Program;

  /**  更新流  */
  updateProgram!: Program;

  /**  纹理  */
  textures: Textures = [];
  /**  背景纹理  */
  backgroundTexture!: WebGLTexture;
  /**  纹理数据（由 createRippleTargets 赋值） */
  textureDelta!: Float32Array<ArrayBuffer>;
  /** 帧缓冲区  */
  framebuffers: WebGLFramebuffer[] = [];
  /** 帧缓冲区数据  */
  bufferWriteIndex: number = 0;
  /**  帧缓冲区数据 */
  bufferReadIndex: number = 1;
  /** 着色器列表，用于后面的注销程序 */
  shaderList: WebGLShader[] = [];

  /** 是否已经初始化了 */
  initialized: boolean = false;
  /** 是否已经完成了注销 */
  disposed: boolean = false;

  /** WebGL 上下文是否已丢失（丢失期间不执行任何 GL 调用） */
  contextLost: boolean = false;

  /** 上下文事件回调（保存在字段上以便 destroy 时精确移除） */
  private readonly contextLostHandler: (event: Event) => void;
  private readonly contextRestoredHandler: () => void;

  /**
   * 当前波纹纹理 / FBO 在 GPU 上真实分配的分辨率。
   * 与 `options.resolution` 区分：后者是用户声明值（可能被 setter 拒绝），
   * 前者用于判断是否需要重建，初始值 0 表示尚未创建。
   */
  private activeResolution: number = 0;

  /**
   * ## 渲染 WebGl 支持
   * 该类**并不总能如期执行** ：
   *   - 当当前宿主不支持 WebGl 时将抛出错误
   *   - 当当前设备不支持 WebGl 某些特性时将抛出错误
   *
   * @param options 用户使用参数
   * @param renderData - 渲染数据
   * @param element
   * @param p -
   */
  constructor(
    private readonly options: DataWithParameters,
    private readonly renderData: RenderData,
    private readonly element: ElementEnvironment,
    private readonly p: P,
  ) {
    this.gl = this.element.gl;
    if (dun) {
      this.p.tag();
    }
    this.initDataStream = this.initDataStream.bind(this);
    this.initDropProgram = this.initDropProgram.bind(this);
    this.initUpdateProgram = this.initUpdateProgram.bind(this);
    this.initRenderProgram = this.initRenderProgram.bind(this);
    this.initTexture = this.initTexture.bind(this);
    this.contextLostHandler = this.onContextLost.bind(this);
    this.contextRestoredHandler = this.onContextRestored.bind(this);
    if (dun) {
      this.p.tag('webGL 初始化');
    }
  }

  /**
   * ## 初始化 / 重建全部 GPU 资源
   *
   * 构造函数与 `webglcontextrestored` 共用：上下文丢失后旧句柄全部失效，
   * 必须按同样顺序重建 FBO、纹理、program、buffer、GL 状态并重新绑定背景图。
   */
  private initializeGpuResources() {
    if (dun) {
      this.p.tag();
    }
    this.initDataStream();
    this.initDropProgram();
    this.initUpdateProgram();
    this.initRenderProgram();
    this.initTexture();
    if (dun) {
      this.p.tag('绑定纹理');
      this.p.tag('初始化资源');
    }
  }

  /**
   * ## 初始化前
   */
  initDataStream() {
    const gl = this.gl;
    const { resolution } = this.options;
    const { config } = this.element;
    const { backgroundInfo } = this.renderData;
    const { pixelWidth, pixelHeight } = backgroundInfo;
    /** 这里使用的是 `pixelWidth , pixelHeight` ，因为初始 viewport 对应默认的帧缓冲，也就是 canvas。真正创建波纹资源在 `createRippleTargets` */
    gl.viewport(0, 0, pixelWidth, pixelHeight);
    /// 加载扩展
    config.extensions.forEach(currentName => gl.getExtension(currentName));

    /**
     * 波纹纹理与 FBO 只依赖 resolution，统一交给 createRippleTargets 创建。
     * 首次调用时旧数组为空、删除操作为空操作；resolution 变化时也复用同一实现。
     */
    this.createRippleTargets(resolution);

    /**
     * 所有模拟和绘制本质都是“对一张全屏四边形跑片元着色器”
     *
     * 这是三个渲染 pass 共用的顶点缓冲，也必须删除（TODO）
     */
    // 初始化 gl 数据流
    this.quad = gl.createBuffer();

    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, +1, -1, +1, +1, -1, +1]),
      gl.STATIC_DRAW,
    );
  }

  /**
   * ## 初始化滴落着色器
   */
  initDropProgram() {
    /** 往波纹高度场注入水滴 */
    this.dropProgram = this.createProgram(
      vertexShader,
      dropProgramFragmentSource,
    );
  }

  /**
   * ## 初始化更新着色器
   */
  initUpdateProgram() {
    /** 推进波动方程一帧 */
    this.updateProgram = this.createProgram(
      vertexShader,
      updateProgramFragmentSource,
    );
  }
  /**
   * ## 初始化渲染着色器
   */
  initRenderProgram() {
    /** 把背景纹理和水波合成到屏幕 */
    this.renderProgram = this.createProgram(
      renderVertexSource,
      renderProgramFragmentSource,
    );
  }
  /**
   * ## 初始化纹理
   */
  initTexture() {
    const { gl } = this;
    /**
     * ### [指定了 uniform 变量的值](https://developer.mozilla.org/zh-CN/docs/Web/API/WebGLRenderingContext/uniform)
     *
     * 三个 program 创建完成后统一上传 delta。uniform 作用于「当前 useProgram 的程序」，
     * 这里显式切换 program，避免依赖 createProgram 遗留的状态。
     */
    this.uploadDeltaUniforms();

    this.backgroundTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.backgroundTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    // 设置透明背景色
    gl.clearColor(0, 0, 0, 0);
    // 设置颜色的混合方式
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.bindImage();
    this.element.canvas.addEventListener(
      'webglcontextlost',
      this.contextLostHandler,
    );
    this.element.canvas.addEventListener(
      'webglcontextrestored',
      this.contextRestoredHandler,
    );
    this.initialized = true;
  }
  /**
   * ## 上下文丢失
   *
   * 必须调用 `preventDefault()`，否则浏览器不会尝试恢复上下文。
   * 丢失期间所有 GPU 句柄失效，不执行任何 GL 操作。
   */
  private onContextLost(event: Event) {
    event.preventDefault();
    this.contextLost = true;
    if (dun) {
      dog.warn('WebGL 上下文丢失，等待恢复');
    }
  }

  /**
   * ## 上下文恢复
   *
   * 重新创建全部 GPU 资源并绑定当前背景纹理；
   * JS 侧的 renderProgram.uniforms 缓存会在下一次 computeTextureBoundaries 中重建，
   * 由 EventAction 检测到恢复后标脏触发。
   */
  private onContextRestored() {
    if (this.disposed) return;
    this.contextLost = false;
    /** 旧 GPU 句柄已随上下文失效，清空引用避免对失效对象调用 delete */
    this.shaderList = [];
    this.textures = [];
    this.framebuffers = [];
    this.activeResolution = 0;
    this.initializeGpuResources();
    if (dun) {
      dog.warn('WebGL 上下文已恢复，GPU 资源重建完成');
    }
  }

  /**
   * ## 创建 / 重建波纹纹理与 FBO
   *
   * 只处理依赖 resolution 的资源：两张波纹纹理、两个 FBO、`textureDelta` 和双缓冲索引。
   * `quad`、program、`backgroundTexture` 与 resolution 无关，仅由构造函数创建一次。
   *
   * 该方法幂等：先删除旧纹理与 FBO 再重建。首次由构造函数调用时旧数组为空，
   * 删除是空操作；分辨率变化时复用同一实现，避免重复 new 一套资源造成泄漏。
   *
   * @param nextResolution 新的波纹纹理边长（正方形）
   */
  private createRippleTargets(nextResolution: number) {
    const { gl, element } = this;
    const { config } = element;

    /** WebGL 删除仍绑定的对象会自动解绑，但是为了避免依赖实现细节，建议在删除前显式 */
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);

    /** 先释放旧纹理与 FBO，防止反复改分辨率时显存泄漏 */
    this.textures.forEach(texture => gl.deleteTexture(texture));
    this.framebuffers.forEach(framebuffer => gl.deleteFramebuffer(framebuffer));
    this.textures = [];
    this.framebuffers = [];
    /** 重置双缓冲索引，从干净的读写目标开始 */
    this.bufferWriteIndex = 0;
    this.bufferReadIndex = 1;

    /** 纹理增量：着色器采样相邻像素的 UV 步长，delta = 1 / resolution */
    const delta = 1 / nextResolution;
    this.textureDelta = new Float32Array([delta, delta]);

    const arrayType = config.arrayType;
    const textureData = arrayType
      ? new arrayType(nextResolution * nextResolution * 4)
      : null;

    /** 循环创建两张纹理和两个 Framebuffer */
    for (let i = 0; i < 2; i++) {
      /**  初始化 WebGLTexture 对象  */
      const texture = gl.createTexture();
      /**  初始化 WebGLFramebuffer 对象  */
      const framebuffer = gl.createFramebuffer();
      /**  将给定的 WebGLFramebuffer 绑定到目标  */
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      /**  将给定的 WebGLTexture 绑定给目标（绑定点）  */
      gl.bindTexture(gl.TEXTURE_2D, texture);
      /**  动画纹理  */
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        config.linearSupport ? gl.LINEAR : gl.NEAREST,
      );
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MAG_FILTER,
        config.linearSupport ? gl.LINEAR : gl.NEAREST,
      );
      /** CLAMP_TO_EDGE 很重要：波纹采样邻边时，如果超出纹理边界，则使用边缘的颜色。它相当于零梯度/ Neumann 边界，波到达边界时会立即消失或环绕，而是反射 */
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      /**
       *
       * (指定二维纹理图像)[https://developer.mozilla.org/zh-CN/docs/Web/API/WebGLRenderingContext/texImage2D]
       *
       */
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        nextResolution,
        nextResolution,
        0,
        gl.RGBA,
        config.type,
        textureData,
      );

      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        texture,
        0,
      );
      this.textures.push(texture);
      this.framebuffers.push(framebuffer);
    }
    /** 记录 GPU 上实际分配的尺寸 */
    this.activeResolution = nextResolution;
  }

  /**
   * ## 上传纹理增量到两个 program
   *
   * `uniform2fv` 作用于「当前 useProgram 的程序」，所以必须逐个显式切换 program，
   * 不能依赖 createProgram 结束时遗留的 program 状态。
   */
  private uploadDeltaUniforms() {
    const { gl } = this;
    gl.useProgram(this.updateProgram.id!);
    gl.uniform2fv(this.updateProgram.locations.delta, this.textureDelta);
    gl.useProgram(this.renderProgram.id!);
    gl.uniform2fv(this.renderProgram.locations.delta, this.textureDelta);
  }

  /**
   * ##  增加 WebGLProgram
   * @param vertexSource
   * @param fragmentSource
   * @param _uniformValues
   *
   * 每次创建两个 shader ，需要注销
   */
  private createProgram(
    vertexSource: string,
    fragmentSource: string,
    _uniformValues?: string,
  ) {
    const { gl } = this;
    if (dun) {
      this.p.tag();
    }
    /** program 也需要放到对象上以方便通过其 id 注销 */
    const program: Program = {
      id: gl.createProgram(),
      uniforms: {},
      locations: {},
    };
    /** 编译顶点着色器 */
    const vertexShader = this.compileSource(gl.VERTEX_SHADER, vertexSource);
    /** 编译片段着色器 */
    const fragmentShader = this.compileSource(
      gl.FRAGMENT_SHADER,
      fragmentSource,
    );
    /**  向 WebGLProgram 添加一个片段  */
    gl.attachShader(program.id, vertexShader);
    /**  向 WebGLProgram 添加一个顶点着色器  */
    gl.attachShader(program.id, fragmentShader);
    /** 链接前显式绑定 vertex 到 location 0，不能依赖驱动自动分配（见 VERTEX_ATTRIB_LOCATION） */
    gl.bindAttribLocation(program.id, VERTEX_ATTRIB_LOCATION, 'vertex');
    /**
     * 最佳实践：program 链接后立刻 deleteShader()
     *
     * shader 已经链接进 program 后，删除 shader 对象不会影响 program 使用；它们会等 program 删除时真正释放
     */
    gl.linkProgram(program.id); /// 链接给定的 WebGLProgram ，从而完成程序的片元和顶点着色器准备

    if (!gl.getProgramParameter(program.id, gl.LINK_STATUS)) {
      throw new Error('link error: ' + gl.getProgramInfoLog(program.id));
    }
    {
      /** 链接成功后，program 已经有了编译结果，shader 对象可以释放 */
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
    }
    gl.useProgram(program.id);
    gl.enableVertexAttribArray(VERTEX_ATTRIB_LOCATION);
    let match;

    const shaderCode = vertexSource + fragmentSource;
    /**  待搜索的正则表达式  */
    const regex = /uniform (\w+) (\w+)/g;
    /**
     * ## 多次匹配
     * 并在找不到时返回 null
     * 每一次匹配都会更新 lastIndex 的数值
     * 该方法是正则表达式的原始方法，强大而有效，但通常不能表达清楚调用的目的
     */
    while (!isNull((match = regex.exec(shaderCode)))) {
      const name = match[2];
      program.locations[name] = gl.getUniformLocation(program.id, name)!;
    }
    if (dun) {
      this.p.tag('构建 program');
    }
    return program;
  }
  /**
   * 编译一个着色器
   * @param type
   * @param source
   */
  private compileSource(type: GLenum, source: string): WebGLShader {
    const { gl } = this;
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source); /// 设置 WebGLShader 着色器
    gl.compileShader(shader); /// 编译一个着色器，使其成为二进制数据，然后就可以被 WebGLProgram 对象所使用
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error('compile error: ' + gl.getShaderInfoLog(shader));
    this.shaderList.push(shader);
    return shader;
  }
  // ++++++++++++++++++++++ 初始化 GL 《〈《〈《〈《 ++++++++++++++++++++++

  /**
   * ## 绑定图片
   * 默认绑定的是 `buildBackground.currentDrawImage`，且不再接受参数，请调用前**保证已设定 `buildBackground.currentDrawImage`**
   */
  bindImage() {
    if (dun) {
      this.p.tag();
      dog.type = false;
    }
    const { gl, renderData, backgroundTexture } = this;
    const { backgroundInfo, currentDrawImage } = renderData;
    const { styleWidth, styleHeight } = backgroundInfo;

    /**
     *  只有维度为 2 的幂的纹理才能重复换行
     * @param x
     */
    const isPowerOfTwo = (x: number) => isZero(x & (x - 1));
    /**  */
    const wrapping =
      isPowerOfTwo(styleWidth) && isPowerOfTwo(styleHeight)
        ? gl.REPEAT
        : gl.CLAMP_TO_EDGE;
    // 将给定的 WebGLTexture 绑定到目标（绑定点）
    gl.bindTexture(gl.TEXTURE_2D, backgroundTexture);
    /**
     * gl.texParameteri(target: GLenum, pname: GLenum, param: GLenum);
     *
     * - target 指定目标的纹理类型
     *    - gl.TEXTURE_D  二维纹理
     *    - gl.TEXTURE_CUBE_MAP 立方体贴图
     * - pname 设置纹理参数类型
     *     -  gl.TEXTURE_WRAP_S: 水平方向（U轴）的纹理坐标超出 [0,1] 时的处理方式。
     *     -  gl.TEXTURE_WRAP_T: 垂直方向（V轴）的纹理坐标超出 [0,1] 时的处理方式。
     *     -  gl.TEXTURE_MIN_FILTER: 纹理缩小（远距离观察）时的采样滤波方式。
     *     -  gl.TEXTURE_MAG_FILTER: 纹理放大（近距离观察）时的采样滤波方式。
     * - param 参数的具体值，取决于 pname：
     *     -  对于 WRAP_S/WRAP_T：
     *              -   gl.REPEAT：重复纹理（默认值）。
     *              -   gl.CLAMP_TO_EDGE：拉伸边缘像素。
     *              -   gl.MIRRORED_REPEAT：镜像重复纹理。
     *       -   对于 MIN_FILTER/MAG_FILTER：
     *              -   gl.LINEAR：线性插值（平滑过渡）。
     *              -   gl.NEAREST：最近邻采样（保留像素感）。
     *              -   （MIN_FILTER 还支持多级渐远纹理相关选项如 gl.LINEAR_MIPMAP_LINEAR）
     *
     */
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapping);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapping);
    if (dun) {
      // dog('即将创建的图像', image);
      dog.type = false;
      dog(
        '本次使用的纹理为',
        dog.type,
        currentDrawImage.tag,
        currentDrawImage.resource,
      );
    }
    /// 指定二维纹理图像
    // parentElement.dataset['render_img'] = textImageSource.tag;
    // parentElement.dataset['render_width'] = textImageSource.width + 'px';
    // parentElement.dataset['render_height'] = textImageSource.height + 'px';
    /** TODO: 这里注释掉看效果 */
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      currentDrawImage.resource,
    );
    if (dun) {
      this.p.tag('绑定纹理图像');
      dog.type = true;
    }
  }
  /**
   * ## 绘制 GL 数据流
   */
  drawQuad() {
    /**
     * WebGl 不知道“水波”是什么，但它知道“四边形”绘制一个矩形，逐个像素执行片元着色器
     */
    const { gl } = this.element;

    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.vertexAttribPointer(VERTEX_ATTRIB_LOCATION, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_FAN, 0, 4);
  }

  /**
   * ## swap 缓冲区索引
   * 每次 `drop` 或 `update` 都是：
   * - 读取 `textures[bufferReadIndex]`
   * - 写入 `framebuffers[bufferWriteIndex]`
   * - 交换索引
   *
   * 原因很简单： GPU 计算不能在同一个纹理上读写，所以需要两个纹理来交替读写
   * - 一张作为这一帧的输入纹理
   * - 一张作为下一帧的输出纹理
   *
   * 交换索引后，下一帧的输入纹理和上一帧的输出纹理就交换了位置，这样就完成了上一帧的计算和渲染
   *
   */
  swapBufferIndices() {
    const { bufferWriteIndex, bufferReadIndex } = this;
    this.bufferWriteIndex = 1 - bufferWriteIndex;
    this.bufferReadIndex = 1 - bufferReadIndex;
  }

  /**
   * ## 绑定纹理
   * @param texture
   * @param unit
   */
  bindTexture(texture: WebGLTexture, unit: number = 0) {
    const { gl } = this;
    /**  激活纹理单元  */
    gl.activeTexture(gl.TEXTURE0 + (unit || 0));
    /**  将给定的 WebGLTexture 绑定到目标点  */
    gl.bindTexture(gl.TEXTURE_2D, texture);
  }

  /**
   * ## 波纹分辨率改变
   *
   * 只重建依赖 resolution 的纹理 / FBO / textureDelta，并同步两个 program 的 delta；
   * program、quad、backgroundTexture 保持不变。viewport 由 `update()` / `drop()` 每帧
   * 按 `options.resolution` 重设，无需在这里处理。（这个过程发生在同一个 task 里同步重建好 GPU 资源。等下一帧 rAF 跑起来，值和资源已经是最新的了）
   */
  resolutionChange() {
    if (this.disposed || this.contextLost) return;
    // 丢失期间不操作失效的 GPU 对象；恢复时 initializeGpuResources 会读取当前 options.resolution 重建
    /** 读取校验后的值：set() 传入的非法值会被 RippleParam 的 setter 拒绝 */
    const nextResolution = this.options.resolution;
    /** 与 GPU 上实际分配的尺寸一致时不做无谓重建 */
    if (nextResolution === this.activeResolution) return;
    this.createRippleTargets(nextResolution);
    this.uploadDeltaUniforms();
  }

  /**
   * ## 注销
   * `gl.createTexture()` 、`gl.createFramebuffer()` 、`gl.createProgram()` 、`gl.createBuffer()` 、`gl.createShader() 返回的看起来是普通的 JS 对象，但他们只是浏览器的句柄
   *
   * 真正的资源在 GPU/浏览器的 WebGL 上下文里：
   * - 纹理像素数据（texture）
   * - 帧缓冲区（framebuffer）
   * - 帧缓冲区附件（framebuffer attachment）
   * - Buffer 数据（）
   * - 着色器程序（shader program）
   * - 顶点数组缓冲区（vertex array buffer）
   * - 编译后的着色器（shader）
   * - 链接后的 program
   *
   * JS 的 GC 只能回收 JS 包装对象，不能保证及时释放 GPU 内存。正确的方式显示调用
   *
   * ```ts
   * gl.deleteTexture(texture);
   * gl.deleteFramebuffer(framebuffer);
   * gl.deleteBuffer(buffer);
   * gl.deleteProgram(program);
   * gl.deleteShader(shader);
   * ```
   * 尤其是同一个 <canvas> 再次执行 getContext('webgl') 时，浏览器会返回同一个 WebGL 上下文，不会自动清空旧资源。所以反复 new Ripples(canvas) 会把旧纹理、旧 FBO 、旧 program 全部留在上下文里。
   */
  destroy() {
    if (this.disposed || !this.gl) return;
    const { gl } = this;
    this.element.canvas.removeEventListener(
      'webglcontextlost',
      this.contextLostHandler,
    );
    this.element.canvas.removeEventListener(
      'webglcontextrestored',
      this.contextRestoredHandler,
    );
    gl.useProgram(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);

    this.textures.forEach(texture => gl.deleteTexture(texture));
    this.framebuffers.forEach(framebuffer => gl.deleteFramebuffer(framebuffer));

    if (this.backgroundTexture) gl.deleteTexture(this.backgroundTexture);
    if (this.quad) gl.deleteBuffer(this.quad);

    if (this.dropProgram) gl.deleteProgram(this.dropProgram.id);
    if (this.updateProgram) gl.deleteProgram(this.updateProgram.id);
    if (this.renderProgram) gl.deleteProgram(this.renderProgram.id);

    this.textures = [];
    this.framebuffers = [];
    this.backgroundTexture = null as any;
    this.quad = null as any;
    this.disposed = true;
  }
}
