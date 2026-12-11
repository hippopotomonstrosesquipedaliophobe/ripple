/**
 * @module @vvi/ripple/gl-source
 * @file gl-source.ts
 * @description _
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-12-11 09:26
 * @version 2.0.0
 * @lastModified 2026-12-11 10:16
 */

/**
 * ## 顶点着色器
 *
 * vertex 是全屏四边形的截剪空间坐标，范围 `[-1, 1]`。
 * 把它装换成 UV 坐标 `[0, 1]`
 * - `gl_Position` - 决定这个顶点画在屏幕或 Framebuffer 哪里
 * - `coord` - 决定当前片元去采样输入纹理的那个位置
 */
export const vertexShader = `
    attribute vec2 vertex;
    varying vec2 coord;
    void main() {
        // 将顶点坐标转换为 [0, 1] 范围
        coord = vertex * 0.5 + 0.5;
        // 将坐标原点移到画布中心
        gl_Position = vec4(vertex, 0.0, 1.0);
}`;

/**
 * ## 更新程序片段源
 *
 * 整个算法中最核心的部分
 */
export const updateProgramFragmentSource = `
    precision highp float;

    uniform sampler2D texture;
    uniform vec2 delta;

    varying vec2 coord;

    void main() {
    vec4 info = texture2D(texture, coord);

    vec2 dx = vec2(delta.x, 0.0);
    vec2 dy = vec2(0.0, delta.y);
    // 计算当前片元（当前点四周高度）的平均高度
    float average = (
        texture2D(texture, coord - dx).r +
        texture2D(texture, coord - dy).r +
        texture2D(texture, coord + dx).r +
        texture2D(texture, coord + dy).r
    ) * 0.25;
        // 这里保存的是一个二维阻尼波
        /// 更新片元移动的速度
        // 用相邻的点平均值移动速度
        // 如果周围比当前点高，当前点会“拉高”，速度增加
        // 数学上， average - info.r 近似于离散拉普拉斯算子：
        //  L = D2(f) = f(x+1, y) + f(x-1, y) + f(x, y+1) + f(x, y-1) - 4f(x, y)
    info.g += (average - info.r) * 2.0;
    // 阻尼。每帧速度乘以 0.995，能量逐渐衰减，所以涟漪越来越弱
    info.g *= 0.995;
    //  当前水面的高度。用速度更新高度
    info.r += info.g;

    gl_FragColor = info;
    }
    `;

/**
 * ## 渲染顶点着色器
 * 这里生成两个坐标
 */
export const renderVertexSource = `
    precision highp float;

    attribute vec2 vertex;
    uniform vec2 topLeft;
    uniform vec2 bottomRight;
    uniform vec2 containerRatio;
    // 用于采样波纹纹理
    varying vec2 ripplesCoord;
    // 用于采样背景纹理
    varying vec2 backgroundCoord;
    void main() {
        // 把屏幕四边形的 [0, 1] 坐标影射到背景纹理的一块 UV 区域
        // 这块区域由 toLeft 和 bottomRight 决定，用来模拟 CSS 的
        // - background-size
        // - background-position
        // - background-attachment 
        backgroundCoord = mix(topLeft, bottomRight, vertex * 0.5 + 0.5);
        backgroundCoord.y = 1.0 - backgroundCoord.y;
        ripplesCoord = vec2(vertex.x, -vertex.y) * containerRatio * 0.5 + 0.5;
        gl_Position = vec4(vertex.x, -vertex.y, 0.0, 1.0);
    }
`;



/**
 * ## 渲染片元着色器
 */
export const renderProgramFragmentSource = `
    precision highp float;

    uniform sampler2D samplerBackground;
    uniform sampler2D samplerRipples;
    uniform vec2 delta;

    uniform float perturbation;
    varying vec2 ripplesCoord;
    varying vec2 backgroundCoord;

    void main() {
        // 读取当前波纹纹理像素
        float height = texture2D(samplerRipples, ripplesCoord).r;
        // 读取相邻的波纹纹理像素
        float heightX = texture2D(samplerRipples, vec2(ripplesCoord.x + delta.x, ripplesCoord.y)).r;
        // 读取相邻的波纹纹理像素
        float heightY = texture2D(samplerRipples, vec2(ripplesCoord.x, ripplesCoord.y + delta.y)).r;
        // 计算当前片元的 x 方向的切向量
        vec3 dx = vec3(delta.x, heightX - height, 0.0);
        // 计算当前片元的 y 方向的切向量
        vec3 dy = vec3(0.0, heightY - height, delta.y);
        // 计算当前片元的法线
        // 二者插乘得到水面的法线，取 .xz 分量后，得到一个二维坡度方向
        vec2 offset = -normalize(cross(dy, dx)).xz;
        // 高光
        // 把坡度方向和一个固定光源方向 (-0.6, 1.0) 做点乘，得到高光强度
        float specular = pow(max(0.0, dot(offset, normalize(vec2(-0.6, 1.0)))), 4.0);
        // 用坡度扰动背景采样坐标
        gl_FragColor = texture2D(samplerBackground, backgroundCoord + offset * perturbation) + specular;
    }
`;


/**
 * ## 滴落程序片段源
 * 水滴滴落或交互导致事件产生的片元在着色器
 */
export const dropProgramFragmentSource = `precision highp float;

    const float PI = 3.141592653589793;
    uniform sampler2D texture;
    uniform vec2 center;
    uniform float radius;
    uniform float strength;

    varying vec2 coord;

    void main() {
        // 逐行解释纹理数据 
        vec4 info = texture2D(texture, coord);
        /// 滴落/交互位置约束
        /** 
         * 计算当前像素到雨滴的中心的距离
            * - 距离为 0 时， drop = 1 
            * - 距离等于 radius 时，drop = 0
            * - 超出半径直接为 0
            */
        float drop = max(0.0, 1.0 - length(center * 0.5 + 0.5 - coord) / radius);
        // 把线性的锥形变成余弦钟形，避免水滴边缘太硬
        drop = 0.5 - cos(drop * PI) * 0.5;
        // 读取当前波纹纹理像素
        // info.r 是高度， info.g 是速度
        // 只增加高度 r ，不直接改变速度 g
        //  所以水滴阶段只是：
        // 在水面高度场上“抬高”一个区域，后续由波动方程自然扩散
        info.r += drop * strength;
        gl_FragColor = info;
}`;