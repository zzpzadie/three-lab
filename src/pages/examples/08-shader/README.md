# 目标/实现/踩坑/题

## 目标
实战：自定义水面、溶解、描边高亮、Bloom 后处理。
验收：
水面：平面 + 自定义 vertex 起伏 + fragment 折射/高光（或简化版液态海报那套波高图）
溶解：点一下物体，noise 溶解消失/出现（补「溶解」）
描边高亮：选中时 rim / Fresnel 描边（补「描边」）
Bloom：发光边缘或能量核走 EffectComposer + UnrealBloomPass（补后处理）
能写 vertex/fragment shader，理解 uniform/varying。

能用 EffectComposer 加后处理。

能大致讲清 WebGLRenderer.render 的主流程。


具体要搞懂：

- 着色器（Shader）：运行在 GPU 上的程序，决定顶点怎么变换、像素怎么着色。它是“工具/实现手段”。

- GLSL ：着色器语言，平时你接触的JavaScript、C、java等语言是在CPU上执行，对于着色器语言GLSL ES是在显卡GPU上执行。用 ShaderMaterial 或 RawShaderMaterial 时，你写的 vertexShader / fragmentShader 字符串就是 GLSL ES 代码

着色器语言GLSL的基本数据类型和C语言一样具有常见的整型数int、浮点数float和布尔值bool类型数据
着色器语言声明变量和TypeScript一样需要注明数据类型，要先声明变量，后赋值或改变。
- WebGL 渲染管线：Three.js 底层通过 WebGL 渲染，当threejs通过WebGL渲染器WebGLRenderer渲染的时候，会做下面几件事：
从几何体BufferGeometry中获取顶点数据，把这些顶点数据存入显存上创建的顶点缓冲区。
顶点着色器功能单元，会执行顶点着色器GLSL ES代码，对这些顶点进行几何体变换(旋转、缩放、平移)
图元装配：比如渲染Mesh，Mesh几何体有多个三角形拼接，三个点为一组生成一个三角形
光栅化：比如在上一步三角形轮廓中，生成填充一个一个片元(像素)
片元着色器功能单元，会执行片元着色器GLSL ES代码，设置颜色值。

WebGL API指的就是gl=canvas.getContext('webgl')返回对象gl的一系列绘制渲染方法，通过WebGL API可以把一个三维场景绘制渲染出来
- ShaderMaterial ：着色器材质，通过着色器GLSL ES语言 (opens new window)自定义材质效果，比如颜色，ShaderMaterial的顶点着色器属性.vertexShader、片元着色器属性.fragmentShader。

- vertex：@vertex表示字符串vertex里面的代码是顶点着色器代码，在GPU渲染管线的顶点着色器单元上执行
- fragment shader：片元着色器
- uniform：使用着色器GLSL ES语言的关键字uniform声明一个透明度变量opacity，opacity的数据类型设置为浮点数float，透明度变量名字你可以自定义，这里命名为opacity
- 顶点颜色varying插值计算：varying关键字声明一个插值计算后的顶点颜色变量vColor。
语法：在顶点着色器主函数main里面，把顶点数据赋值给另一个varying声明的变量即可

- 后处理（Post-processing）：在场景正常渲染完成后，对整张渲染结果图像再做一次或多次处理的渲染阶段/技术。它是“流程/功能”。后处理也不是 render 内部多出来的一步。EffectComposer 是在你自己的循环里先让场景画进一张贴图，再拿这张贴图另画一遍
- Bloom 后处理：Bloom发光通道，UnrealBloomPass.js，UnrealBloomPass参数1是一个二维向量Vector2，二维向量尺x、y分量要和Canvas画布的宽、高度尺寸保持一致。
- EffectComposer：后处理扩展库，threejs提供了很多后处理通道，想实现什么样的后期处理效果，需要调用threejs对应的后处理通道扩展库。threejs文件包examples文件目录，全文检索关键词EffectComposer，可以找到后处理的很多案例。
- RenderTarget
- 自定义材质

后处理通常用着色器实现，但着色器不只用于后处理；后处理也不一定必须自己写着色器。
## 实现
threejs进阶数学几何计算 https://www.webgl3d.cn/pages/001888/
WebGL ：https://www.webgl3d.cn/pages/9bc0db/
着色器：https://webgl3d.cn/pages/d30795/
## 踩坑
### 后处理通道
要在全局添加，不能重复
composer.addPass渲染器通道需要初始化一次（和 composer 创建放一起）
resize 时同步composer.setSize(w, h)outlinePass.setSize(w, h)
UnrealBloomPass 不能像 OutlinePass 那样选对象。 它吃的是整张画面里「够亮」的像素，按亮度阈值泛光，没有 selectedObjects
## 题


###  ShaderMaterial 和 RawShaderMaterial 区别？
RawShaderMaterial这个类的工作方式与着色器材质相同，只是内置统一变量和属性的定义不会自动添加到 GLSL 着色器代码的前面。
### 后处理原理？
在场景正常渲染完成后，对整张渲染结果图像再做一次或多次处理的渲染阶段/技术
后处理也不是 render 内部多出来的一步。EffectComposer 是在你自己的循环里先让场景画进一张贴图，再拿这张贴图另画一遍
### WebGLRenderer.render 的主流程
Three.js 底层通过 WebGL 渲染，当threejs通过WebGL渲染器WebGLRenderer渲染的时候，会做下面几件事：
从几何体BufferGeometry中获取顶点数据，把这些顶点数据存入显存上创建的顶点缓冲区。
顶点着色器功能单元，会执行顶点着色器GLSL ES代码，对这些顶点进行几何体变换(旋转、缩放、平移)
图元装配：比如渲染Mesh，Mesh几何体有多个三角形拼接，三个点为一组生成一个三角形
光栅化：比如在上一步三角形轮廓中，生成填充一个一个片元(像素)
片元着色器功能单元，会执行片元着色器GLSL ES代码，设置颜色值。