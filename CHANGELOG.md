# 更新日志 📔

## 2.0.0 (2026-11-17)

- 为自己的手贱买单
- 加强了加载图片背景的校验
- 优化了逻辑
  - 降低了内存泄漏的风险
  - 多处进行了销毁时的处理，进一步降低内存泄漏
  - 销毁时提前销毁未加载的图像资源回调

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
