/**
 * @module @vvi/ripple/training
 * @file main.ts
 * @description _
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-07-09 16:53
 * @version 1.0.0
 * @lastModified 2026-12-12 22:25
 */

import { Ripples } from '../class-ripple';

/**
 *
 */
function main() {
  const canvas = document.createElement('canvas');
  const div = document.createElement('div');
  div.style = `
    width: 100vw;
    height: 100vh;
  `;
  div.appendChild(canvas);
  document.body.appendChild(div);
  const ripple = new Ripples(canvas);
  console.log(ripple);
}

main();
