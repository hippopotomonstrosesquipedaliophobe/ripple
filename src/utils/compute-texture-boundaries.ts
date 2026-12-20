/**
 * @module @vvi/ripple/compute-texture-boundaries
 * @file compute-texture-boundaries.ts
 * @description 构建默认纹理边界
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-14 07:30
 * @version 2.0.0
 * @lastModified 2026-12-19 19:23
 */

import type { ElementEnvironment } from '../class-element-environment';
import type { RenderData } from '../class-render-data';
import type { RippleGl } from '../class-webgl';
import { dog } from './dog';
import { isPercentage, translateBackgroundPosition } from './tools';

/**  计算纹理边界及背景图  */
export function computeTextureBoundaries(
  renderData: RenderData,
  element: ElementEnvironment,
  rippleGl: RippleGl,
) {
  if (dun) {
    dog.type = false;
  }

  /**
   * 父级样式与几何信息已在低频回调中集中读取到快照里，
   * 本函数每帧只读快照，不再访问 getComputedStyle / scrollWidth 等 DOM 属性。
   */
  const {
    backgroundSize,
    backgroundPosition: parentBackgroundPosition,
    containerLeft,
    containerTop,
    containerWidth,
    containerHeight,
    parentOffsetLeft,
    parentOffsetTop,
  } = renderData.textureBoundarySource;
  /**  drawingBuffer 的实际尺寸，与 draw() 的 viewport 保持同一数据源  */
  const { canvas } = element;
  /** 父元素样式 background-position 的值  */
  const backgroundPosition = translateBackgroundPosition(
    parentBackgroundPosition,
  );
  // container 的四值已按 backgroundAttachment 在快照刷新时算好，这里直接组装
  const container = {
    left: containerLeft,
    top: containerTop,
    width: containerWidth,
    height: containerHeight,
  };

  // TODO: background-clip
  /**  背景图的宽度  */
  let backgroundWidth: string | number;
  /**  背景图的高度  */
  let backgroundHeight: string | number;

  const { styleWidth, styleHeight } = renderData.backgroundInfo;
  /**  背景图的尺寸  */
  if (backgroundSize === 'cover') {
    const scale = Math.max(
      container.width / styleWidth,
      container.height / styleHeight,
    );
    backgroundWidth = styleWidth * scale;
    backgroundHeight = styleHeight * scale;
  } else if (backgroundSize === 'contain') {
    const scale = Math.min(
      container.width / styleWidth,
      container.height / styleHeight,
    );
    backgroundWidth = styleWidth * scale;
    backgroundHeight = styleHeight * scale;
  } else {
    const _backgroundSize = backgroundSize.split(' ');
    backgroundWidth = _backgroundSize[0] || '';
    backgroundHeight = _backgroundSize[1] || backgroundWidth;

    if (isPercentage(backgroundWidth)) {
      backgroundWidth = (container.width * parseFloat(backgroundWidth)) / 100;
    } else if (backgroundWidth !== 'auto') {
      backgroundWidth = parseFloat(backgroundWidth);
    }

    if (isPercentage(backgroundHeight)) {
      backgroundHeight =
        (container.height * parseFloat(backgroundHeight)) / 100;
    } else if (backgroundHeight !== 'auto') {
      backgroundHeight = parseFloat(backgroundHeight);
    }

    if (backgroundWidth === 'auto' && backgroundHeight === 'auto') {
      backgroundWidth = styleWidth;
      backgroundHeight = styleHeight;
    } else {
      if (backgroundWidth === 'auto') {
        backgroundWidth = styleWidth * (Number(backgroundHeight) / styleHeight);
      }

      if (backgroundHeight === 'auto') {
        backgroundHeight = styleHeight * (Number(backgroundWidth) / styleWidth);
      }
    }
  }

  // 计算 backgroundX 及 backgroundY 在的值
  /**  计算背景的渲染横轴位置  */
  let backgroundX = (backgroundPosition && backgroundPosition[0]) || '0%';
  /**  计算背景的渲染纵轴位置  */
  let backgroundY = (backgroundPosition && backgroundPosition[1]) || '0%';

  if (isPercentage(backgroundX)) {
    backgroundX = (
      container.left +
      ((container.width - Number(backgroundWidth)) * parseFloat(backgroundX)) /
        100
    ).toString();
  } else {
    backgroundX = (container.left + parseFloat(backgroundX)).toString();
  }

  if (isPercentage(backgroundY)) {
    backgroundY = (
      container.top +
      ((container.height - Number(backgroundHeight)) *
        parseFloat(backgroundY)) /
        100
    ).toString();
  } else {
    backgroundY = (container.top + parseFloat(backgroundY)).toString();
  }

  if (dun) {
    dog(
      '计算得到的背景的尺寸的值',
      backgroundWidth,
      backgroundHeight,
      backgroundX,
      backgroundY,
    );
  }

  /**  计算在 WebGL 着色器中使用的纹理坐标 （UV 坐标）的起点（左上角位置）   */
  rippleGl.renderProgram.uniforms.topLeft = new Float32Array([
    -Number(backgroundX) / Number(backgroundWidth),
    -Number(backgroundY) / Number(backgroundHeight),
  ]);
  // renderData.renderProgram.uniforms.topLeft = new Float32Array([
  //   (parentNode.offsetLeft - Number(backgroundX)) / backgroundWidth,
  //   (parentNode.offsetTop - Number(backgroundY)) / backgroundHeight,
  // ]);
  if (dun) {
    dog('父级元素的偏移', parentOffsetLeft, parentOffsetTop);
  }
  /**    */
  rippleGl.renderProgram.uniforms.bottomRight = new Float32Array([
    rippleGl.renderProgram.uniforms.topLeft[0] +
      styleWidth / Number(backgroundWidth),
    rippleGl.renderProgram.uniforms.topLeft[1] +
      styleHeight / Number(backgroundHeight),
  ]);
  /**
   * canvas 中较大的边。用 drawingBuffer 的实际尺寸，
   * 与 draw() 的 viewport 保持同一数据源，避免拖动窗口期间比例错配。
   */
  const maxSide: number = Math.max(canvas.width, canvas.height);

  /**
   * 因为波纹纹理永远是 resolution x resolution 的正方形，而 canvas 通常不是正方形
   */
  rippleGl.renderProgram.uniforms.containerRatio = new Float32Array([
    canvas.width / maxSide,
    canvas.height / maxSide,
  ]);
  if (dun) {
    dog.type = true;
  }
}
