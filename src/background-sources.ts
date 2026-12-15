/**
 * @module @vvi/ripple/background-sources
 * @file background-sources.ts
 * @description 背景来源策略：封装四种来源的识别、参数解析与变更标签
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-13 22:06
 * @version 2.0.0
 * @lastModified 2026-12-15 10:58
 */

import { isArray, isString } from '@vvi/is';
import type { DataWithParameters } from './class-data-with-param';
import type { ElementMeta } from './class-element-meta';
import type { DrawImageKind } from './types';
import { dog } from './utils/dog';
import { extractUrl, isNoneBackGroundColor } from './utils/tools';

/**
 * ## 来源上下文
 *
 * 识别与解析所需的只读输入，由 BuildBackground 每次现取。
 */
export interface SourceContext {
  options: DataWithParameters;
  elementMeta: ElementMeta;
}

/**
 * ## 背景来源策略
 *
 * 只负责"是不是我 / 参数是什么 / 变化标记是什么"，
 * 资源构建、入队、降级编排仍由调用方（BuildBackground）负责。
 */
export interface BackgroundSource<T> {
  /** 与 DrawImage.kind 对应的来源标识 */
  readonly kind: DrawImageKind;
  /** 当前配置是否命中此来源 */
  detect(ctx: SourceContext): boolean;
  /** 解析构建所需的参数 */
  parse(ctx: SourceContext): T;
  /** forbiddenRunSide 中用于比较当前配置的标签 */
  changeTag(ctx: SourceContext): string | null;
}

/**
 * ## 解析图片地址
 */
function parseImageSource({
  options,
  elementMeta,
}: SourceContext): string | null {
  const { imgUrl } = options;
  const { lastUseStyle } = elementMeta;
  return (
    (isString(imgUrl) && imgUrl) || extractUrl(lastUseStyle?.backgroundImage)
  );
}

/**
 * ## 解析渐变色列表
 */
function parseColorList({ options, elementMeta }: SourceContext): string[] {
  const { imgUrl } = options;
  const { originStyle } = elementMeta;
  return (
    ((isArray(imgUrl) && imgUrl.length > 1 && imgUrl) ||
      originStyle?.backgroundImage
        .replace(/^.*linear-gradient\((.*)\).*$/, '$1')
        .split('),')
        .map(e => {
          e = e.trim();
          if (!e.endsWith(')')) e += ')';
          return e;
        })
        .filter(e => e.startsWith('rgb') || e.startsWith('#'))) ??
    []
  );
}

/**
 * ## 解析纯色背景色值
 */
function parseColor({ options, elementMeta }: SourceContext): string {
  const { originStyle } = elementMeta;
  return (
    (isArray(options.imgUrl) &&
      options.imgUrl.length === 1 &&
      options.imgUrl[0]) ||
    originStyle?.backgroundColor ||
    (elementMeta.isDark ? '#000000' : '#ffffff')
  );
}

/** 图片来源 */
export const imageSource: BackgroundSource<string | null> = {
  kind: 'image',
  parse: parseImageSource,
  detect: ctx => parseImageSource(ctx) !== null,
  changeTag: parseImageSource,
};

/** 线性渐变来源 */
export const gradientSource: BackgroundSource<string[]> = {
  kind: 'linear-gradient',
  parse: parseColorList,
  detect(ctx) {
    const { options, elementMeta } = ctx;
    const { originStyle } = elementMeta;
    if (
      !/linear-gradient\(.*\)/.test(originStyle.backgroundImage) &&
      !isArray(options.imgUrl)
    ) {
      if (dun) {
        dog('当前不符合渐变配置');
      }
      return false;
    }
    return parseColorList(ctx).length >= 2;
  },
  changeTag(ctx) {
    const { imgUrl } = ctx.options;
    return (isArray(imgUrl) && imgUrl.join('_')) || '';
  },
};

/** 纯色来源 */
export const solidSource: BackgroundSource<string> = {
  kind: 'background-color',
  parse: parseColor,
  detect(ctx) {
    const { options, elementMeta } = ctx;
    const { originStyle } = elementMeta;
    if (
      isNoneBackGroundColor(originStyle.backgroundColor) &&
      (!isArray(options.imgUrl) || options.imgUrl.length !== 1)
    ) {
      if (dun) {
        dog('当前没有配置背景色');
        dog.type = true;
      }
      return false;
    }
    return true;
  },
  changeTag: parseColor,
};

/** 默认来源：其余来源都不命中时的兜底 */
export const defaultSource: BackgroundSource<null> = {
  kind: 'default',
  parse: () => null,
  detect(ctx) {
    return !(
      imageSource.detect(ctx) ||
      gradientSource.detect(ctx) ||
      solidSource.detect(ctx)
    );
  },
  changeTag: () => null,
};
