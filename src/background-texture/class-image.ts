/**
 * @module @vvi/ripple/class-build-image
 * @file class-image.ts
 * @description 设定图像背景
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-16 11:37
 * @version 2.0.0
 * @lastModified 2026-12-22 22:28
 */

import { isString } from '@vvi/is';
import type { DataWithParameters } from '../class-data-with-param';
import type { ElementMeta } from '../class-element-meta';
import type { P } from '../class-performance';
import type { RenderData } from '../class-render-data';
import { dog } from '../utils/dog';
import { extractUrl, createImageBySrc } from '../utils/tools';
import type { DrawImage } from './type';

/**
 * ## 构建图像
 */
export class BuildImage {
  /**
   * 当前渲染的图片地址
   */
  private currentSrc: string = '';
  /**
   *
   */
  constructor(
    private options: DataWithParameters,
    private elementMeta: ElementMeta,
    private renderData: RenderData,
    private p: P,
  ) {
    this.loaded = this.loaded.bind(this);
  }

  /**
   * ## 解析图像路径
   */
  parse() {
    const { options, elementMeta } = this;
    const { imgUrl } = options;
    const { lastUseStyle } = elementMeta;
    return (
      (isString(imgUrl) && imgUrl) || extractUrl(lastUseStyle?.backgroundImage)
    );
  }

  /**
   * ## 判定是否是当前的模式
   */
  is() {
    return this.parse() !== null;
  }

  /**
   * ## 加载
   */
  load(): Promise<DrawImage> {
    /**
     * ## 加载图像
     *
     * 触发时机：
     *
     * - 事件触发 (父级尺寸发生变化时、父级设定样式发生变化时)
     * - 用户设定级别 imgUrl 发生变化时（在协调类中订阅）
     * - 初始化 GL 数据时
     *
     * 在加载过程中如果渲染的图片为非法的（加载错误）那么将查找当前的背景色或是背景图作为依据，再就是都没有的情况下将会渲染一个类似于旧地板的色
     */
    if (dun) {
      this.p.tag();
      dog.type = false;
      dog('开始下载图片');
    }

    const { options, renderData } = this;
    const { backgroundInfo, isDark } = renderData;
    const { styleWidth, styleHeight } = backgroundInfo;
    const newImageSource = this.parse();
    if (!newImageSource) return Promise.reject();
    options.imageKind = 'image'; // 设置新的状态
    if (dun) {
      dog('当前获取的图像资源为', newImageSource);
    }

    return new Promise((resolve, reject) => {
      // 虚假来源意味着没有背景。
      if (!newImageSource) {
        if (dun) {
          dog('没有原始图像，尝试使用渐变');
        }
        reject();
        if (dun) {
          dog.type = true;
          this.p.tag('设置图像');
        }
        return;
      }
      // 从新图像加载纹理。
      const image = createImageBySrc(newImageSource, styleWidth, styleHeight);
      // 当图像源是数据 URI 时禁用 CORS。
      // TODO
      image.crossOrigin = options.crossOrigin;
      // 倘若图片资源未更改，则无需从新下载（但需要有值前提下）
      // 图片资源未更改，但是尺寸发生变化时亦会触发该方法
      renderData.imageSource = this.currentSrc = image.src;

      this.renderData.currentImage = image;
      //  图像资源如果存在则直接加载执行
      if (image.complete) {
        this.loaded(resolve, reject);
      } else {
        image.onload = () => {
          if (this.renderData.currentImage.src !== this.currentSrc) {
            reject();
            return;
          }
          if (image.naturalWidth === 0 || image.naturalHeight === 0) {
            if (dun) {
              dog('下载图片失败');
            }
            reject();
            return;
          }
          const nest: DrawImage = {
            resource: image,
            kind: 'image',
            tag: newImageSource,
            isDark,
            ...backgroundInfo,
          };
          resolve(nest);
        };
        // 下载图像出错
        image.onerror = () => {
          if (dun) {
            dog('下载图像错误');
            dog.type = true;
          }
          reject();
        };
      }

      if (dun) {
        this.p.tag('下载图片');
      }
    });
  }

  /**
   * ## 图片下载
   * @param resolve - 顺利执行（实际并不关心该状态）
   * @param reject - 拒绝后执行（关系到执行下一个状态）
   */
  private loaded(resolve: (value: DrawImage) => void, reject: () => void) {
    const image = this.renderData.currentImage;
    if (!image) {
      reject();
      return;
    }
    if (image.naturalWidth === 0 || image.naturalHeight === 0) {
      if (dun) {
        dog('下载图片失败');
      }
      reject();
      return;
    }
    const nest: DrawImage = {
      resource: image,
      kind: 'image',
      tag: image.src,
      isDark: this.renderData.isDark,
      ...this.renderData.backgroundInfo,
    };
    resolve(nest);

    // if (dun) {
    //   dog('当前下载背景图', newImageSource);
    //   dog('背景图下载完毕', options.toBeList.length);
    //   dog('当前是否在渐变', renderData.isTransitioning);
    // }

    // //  当前是否在渲染
    // if (renderData.isTransitioning && !isEmptyArray(options.toBeList)) {
    //   // 下载有效背景时清理默认的背景纹理和同地址的背景纹理
    //   options.toBeList.length = 1;
    //   options.toBeList.push(
    //     ...options.toBeList
    //       .slice(1)
    //       .filter(
    //         e =>
    //           e.kind === 'image' &&
    //           (Math.abs(e.styleWidth - styleWidth) > 2 ||
    //             Math.abs(e.styleHeight - styleHeight) > 2 ||
    //             e.tag !== newImageSource),
    //       ),
    //   );
    // } else {
    //   /// 当前并不在渐变直接清空带渲染层
    //   options.toBeList.length = 0;
    // }
    // options.toBeList.push({
    //   resource: image,
    //   kind: 'image',
    //   tag: newImageSource,
    //   isDark: elementMeta.isDark,
    //   ...backgroundInfo,
    // }); // 设置渐变过去

    // if (dun) {
    //   dog('添加后的列表长度', options.toBeList);
    // }
    // renderData.run(); // 开启渐变
    // if (dun) {
    //   dog.type = true;
    // }
  }
}
