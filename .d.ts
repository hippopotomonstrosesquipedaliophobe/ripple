/**
 * @module @vvi/ripple/.d
 * @file .d.ts
 * @description _
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-07-05 17:46
 * @version 1.0.0
 * @lastModified 2026-07-09 17:10
 */
/// <reference types="@rsbuild/core/types" />

/** 扩展 global */
declare global {
  interface Window {
    /** 一个由  @rollup/plugin-replace 注入的变量 */
    dun: boolean;
  }

  /** 一个由  @rollup/plugin-replace 注入的变量 */
  const dun: boolean;
}

/** 一个由  @rollup/plugin-replace 注入的变量 */
// declare const dun: boolean;

/** 保证该文件被识别为模块  */
export {};
