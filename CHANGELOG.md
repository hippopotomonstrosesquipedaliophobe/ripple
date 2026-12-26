# 更新日志 📔

## 2.0.0 (2026-11-17)

- 为自己的手贱买单
- 加强了加载图片背景的校验
- 当前支持了高清屏的适配，但是由于考虑到内存占用问题，并没有以直接当前设备像素比为基准，而是设定了最高为 4 倍
- 优化了逻辑
  - 降低了内存泄漏的风险
  - 多处进行了销毁时的处理，进一步降低内存泄漏
  - 销毁时提前销毁未加载的图像资源回调
- 优化了默认背景时渲染的逻辑，避免了全屏渲染而是使用 `ctxR.createPattern(canvas, 'repeat');` 进行平铺降低计算量；同时将 1/8 像素扩展整图时，使用单个 for 循环而不是 4 个 for 循环处理值
- 修复了传入数据变化后没有经过校验
- 修复了传入的 resolution 值的校验和通过校验后未更新片元和着色器的 bug
- 修复了在代码中多次读取父级元素的属性或样式值导致可能触发的多次强制回流
- 优化了性能，降低了执行耗时
- 初始化改为分帧执行，降低首帧主线程阻塞；新增 `init()` / `syncBuild()` / `stepBuild()` 及销毁后重启能力
- 新增 `ready` Promise：分帧初始化完成（或销毁）时结束等待；未就绪期间的 `set()` / `pause()` / `play()` 会自动排队并在订阅建立后生效，WebGL 与浮点纹理支持在构造时同步校验，`try...catch` 可捕获
- 修复 WebGL `resolution` 变化后纹理 / FBO / delta 未同步重建、双缓冲自读导致的白屏、dpr 变化链路、fixed 背景定位与滚动联动、WebGL 上下文丢失恢复、图片跨域加载时机等问题
- 图片 `crossOrigin` 默认值由 `no-cors` 改为 `anonymous`（破坏性：未返回 CORS 响应头的跨域图片将加载失败并回退到默认背景）
- **破坏性变更**：`Ripples.get()` 返回值类型改为 `DataWithParameters[T] | null`，销毁后返回 `null`，调用方需判空

## 1.1.1 (2026-10-18)

- 维护信息

## 1.1.0 (2026-7-19)

导出了部分默认值：

- `defaultDataKey` （别名 `rippleDefaultDataKey` ）：默认可用值的键集合
- `defaultImgUrl` （别名 `rippleDefaultImgUrl` ）：默认的图像 URL （ `null` ）
- `defaultResolution` （别名 `rippleDefaultResolution` ）：默认的波速值 （ `350` ）
- `defaultDropRadius` （别名 `rippleDefaultDroRadius` ）：默认波动强度（ `12` ）
- `defaultPerturbation` （别名 `rippleDefaultPerturbation` ）：默认扰动系数（ `0.01` ）
- `defaultData` （别名 `rippleDefaultData` ）：默认值

## 1.0.1 (2026-7-16)

- 移除打包后的 "package.json" 文件的 "type" 属性的，该属性添加影响 cjs 的引用方式
- 移除多余的 "module" 属性

## v1.0.0 (2026-7-5)

- 构建该项目
