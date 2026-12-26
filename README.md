# ripple

[![version](<https://img.shields.io/npm/v/@vvi/ripple.svg?logo=npm&logoColor=rgb(0,0,0)&label=版本号&labelColor=rgb(73,73,228)&color=rgb(0,0,0)>)](https://www.npmjs.com/package/@vvi/ripple) [![issues 提交](<https://img.shields.io/badge/issues-提交-rgb(255,0,63)?logo=github>)](https://github.com/hippopotomonstrosesquipedaliophobe/ripple/issues)

提供一个无 ui 的 ripple 类（由包 [enr](https://www.npmjs.com/package/enr) 拆分而来）。

## 安装

```bash
npm install --save @vvi/ripple

# pnpm
pnpm add --save @vvi/ripple

# yarn
yarn add --save @vvi/ripple
```

## 说明

> [!Note]
>
> 该模块魔改自 [jquery.ripples](https://github.com/sirxemic/jquery.ripples)

- 尽管接受所有的 style 属性，但是 `position` 还是期待是非 'static' 值，否则将影响涟漪背景的渲染位置和显示状态；
- 当前如果设置了 `background` 的话，有可能在恢复时使得其覆盖其他子属性；
- 当前期待使用 `background-color` 设置背景色，而不是在上面的 `background` 中设置背景色。譬如`background-color: #f0f6;`
- 当前更期待使用配置参数 `option` 的 'imgUrl' 来配置目标背景图（请注意图源的跨域问题）。譬如：`imgUrl: 'background.png'`
- 当然，也可以使用标准的 `background-image` 配置符合要求的背景图片（目前仅支持单张图配置）。譬如：`background-image: url(background.png);`
- 当前可配置 `background-image` 为渐变色，但仅支持从上到下的线性渐变（仅支持单渐变）。譬如： `background-image: linear-gradient(black, transparent);`
- 在同时配置了 `imgUrl`、`background-image`、`background-color` 时仅会显示一个效果（混合效果暂时并未实现）。优先展示 `imgUrl`，然后是 `background-image`，之后是 `background-color` 。如果都未设置则会展示默认的老式地板砖背景图
- 尽量不要是使用透明色或是当前的主背景色，否则导致涟漪的效果不明显

开发者提示：**切换背景最好不要通过设置样式，显示使用 `param.imgUrl` 效果更佳**

## 使用

```ts
import { Ripples, type RipplesOptions } from '@vvi/ripple';

/** 用户渲染的 canvas 元素节点 */
const canvasElement : HTMLCanvasElement = document.querySelect('canvas#ripple');

/** 配置涟漪状态 */
const rippleOption: RipplesOptions = {
    perturbation: 0.2, // 设定扰动系数，增强扰动效果
    interactive: false, // 关闭光标在父级元素滑动痕迹
    raindropsTimeInterval: 2400, // 定义无操作时雨滴滴落间隔（若 `idleFluctuations` 值为 `false` 时该值无效）
    darkMode: true, // 当前模式为暗黑模式
}

/** 渲染涟漪 */
const ripple = new Ripples(canvasElement, rippleOption);

ripple.ready(()=> {

    // 请等待 ripple 初始化完成，默认下面是 ripple.initialized === true 后执行

ripple.raindropsFall(); // 随机手动触发一个雨滴
ripple.pause(); // 暂停涟漪
ripple.play(); // 播放涟漪
ripple.changePlayingState(); // 切换状态
ripple.set('rippleOptionKey', value); // 更新原始涟漪状态

});


...

/** 在移除 canvas 或父级 div 元素节点前请先注销涟漪 */
ripple.destroy();
```

> > 注意：
>
> 1. 当前默认使用 `new Ripple(canvas, options)` 加载是非同步的，如果需要同步加载，请使用 `new Ripple(canvas, options).init()` 或 `Ripple.syncBuild(canvas, options)` 构建
>
> 2. 非同步加载，请确保加载后（在调用初始化后约 20 帧）在进行操作，提前设置值可能缓存执行，但尽量不要这样做
>
> 3. 调用 `ripple.initStep()` 仅会提前一帧执行，当连续多次（20 次以上）调用则等同与一次调用 `ripple.init()` 强制同步初始化
>
> 4. 分布加载期间可以设置新值将被缓存，在初始化后将使用新值
>
> 5. 使用 `Ripples.stepBuild(canvas, options)` 等同于 `new Ripple(canvas, options)`，且当作语法糖
>
> 6. 实例销毁后，再调用 `ripple.get(property)` 将返回 `null`
>
> 7. 执行分布加载，可通过 `ripple.ready.then(( )=> { /** 这里肯定是执行完毕了 */ })`

## 默认值使用

导出了部分默认值：

- `defaultDataKey` （别名 `rippleDefaultDataKey` ）：默认可用值的键集合
- `defaultImgUrl` （别名 `rippleDefaultImgUrl` ）：默认的图像 URL （ `null` ）
- `defaultResolution` （别名 `rippleDefaultResolution` ）：默认的波速值 （ `350` ）
- `defaultDropRadius` （别名 `rippleDefaultDroRadius` ）：默认波动强度（ `12` ）
- `defaultPerturbation` （别名 `rippleDefaultPerturbation` ）：默认扰动系数（ `0.01` ）
- `defaultData` （别名 `rippleDefaultData` ）：默认值

## 状态

此软件包是 `MrMudBean` 生态系统的一部分。
它使用严格的 TypeScript 编写，并通过 Rollup 构建进行验证。
虽然单元测试较少，但 API 稳定，并在生产环境中大量使用。
