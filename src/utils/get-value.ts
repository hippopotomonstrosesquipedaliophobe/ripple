/**
 * @module @vvi/ripple/get-value
 * @file get-value.ts
 * @description _
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-01 10:23
 * @version 2.0.0
 * @lastModified 2026-12-01 10:23
 */

import { getRandomInt } from '@vvi/utils';

/**
 *
 */
export function getValue(size: number) {
  return getRandomInt(size || 1);
}
