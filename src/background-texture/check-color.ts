/**
 * @module @vvi/ripple/check-color
 * @file check-color.ts
 * @description 校验是否是色值
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-21 22:23
 * @version 2.0.0
 * @lastModified 2026-12-22 16:18
 */

/**
 * ## 校验是否是色值
 *
 * （但是并不是最优解）
 */
export function checkColor(value: string): boolean {
  // HEX
  if (/^#([0-9a-fA-F]{3,4}){1,2}$/.test(value)) return true;
  // RGB / RGBA
  if (
    /^rgba?\(\s*(\d{1,3}%?|\d*\.\d+%?)\s*[, ]\s*(\d{1,3}%?|\d*\.\d+%?)\s*[, ]\s*(\d{1,3}%?|\d*\.\d+%?)\s*(?:[, /]\s*(\d*\.?\d+%?)\s*)?\)$/.test(
      value,
    )
  )
    return true;

  // HSL / HSLA
  if (
    /^hsla?\(\s*(\d{1,3}|\d*\.\d+)\s*[, ]\s*(\d{1,3}%|\d*\.\d+%)\s*[, ]\s*(\d{1,3}%|\d*\.\d+%)\s*(?:[, /]\s*(\d*\.?\d+%?)\s*)?\)$/.test(
      value,
    )
  )
    return true;

  return false;
}

const d_d_color = '#00000003';

/**
 * ## 校验是否是标准的色值
 */
export function isValidColor(
  color: string,
  canvas: HTMLCanvasElement,
): boolean {
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.save();
    ctx.fillStyle = d_d_color;
    ctx.fillStyle = color;

    const is = ctx.fillStyle !== d_d_color;
    ctx.restore();
    return is;
  }
  return false;
}

/**
 * ## 检测是否支持色值
 */
export function supportColor(value: string) {
  return CSS.supports('color', value);
}
