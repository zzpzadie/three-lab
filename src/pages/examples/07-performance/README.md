# 目标/实现/踩坑/题

## 目标

学什么：Draw Call、InstancedMesh、合并几何、LOD、视锥剔除、纹理压缩、内存管理、性能面板。
实战：渲染 1 万个物体，对比普通 Mesh 和 InstancedMesh，记录 FPS、Draw Calls、内存。
验收：

能用 renderer.info 和 Spector.js 定位瓶颈。

能写优化前后对比报告。

具体要搞懂：

- 

## 实现
InstancedMesh:一种支持实例化渲染的网格特殊版本。如果你需要渲染大量具有相同几何形状和材质（s），但具有不同世界变换的对象，请使用这个类。使用'InstancedMesh'将帮助你减少绘制调用次数，从而提高应用程序的整体渲染性能。

合并几何：多个静态小 Mesh 合成一个大 BufferGeometry（如 BufferGeometryUtils.mergeGeometries）

每个 LOD 层次都与一个对象相关联，并且在指定的距离之间可以切换渲染。通常情况下，你会创建三个网格，一个用于远处（低细节），一个用于中距离（中等细节），以及一个用于近距离（高细节）

视锥剔除：相机看不见的物体不画（Three 默认对 Object3D 有 frustum culling）

纹理压缩：用压缩格式（如 KTX2/Basis）或缩小分辨率、图集

内存管理：不用的 geometry/material/texture dispose，纹理别重复加载，及时 remove

性能面板 ：renderer.info、自建 FPS 表、Spector.js、Stats.js

renderer.info：包含有关 GPU 内存和渲染过程的系列统计信息。用于调试和监控。

Spector.js：用于捕获和分析 WebGL 帧的调试工具，功能包括 Shader 可视化、完整上下文信息、堆栈跟踪等，并且兼容所有 WebGL 平台和引擎。Chrome 装 Spector.js 扩展，在 canvas 上 Capture：能看到真实 WebGL draw* 次数（和 renderer.info.render.calls 对照）能看每帧命令、纹理、缓冲

Draw Call： CPU 向 GPU 发的一次「画」指令（一次 drawArrays / drawElements / 实例化绘制等）本帧里这个数字越大，通常 CPU 提交绘制的压力越大（还要结合三角形数、材质复杂度一起看）

帧率（FPS） 是每秒画完多少帧。60 FPS 表示大约每 16.7 毫秒画一帧

# 07-performance 优化对比报告

## 环境
浏览器 / 机器 / 10000 个 Box / WebGLRenderer / pixelRatio≤2

## 数据
| 方案 | FPS | calls | triangles | geometries |
| 普通 Mesh | 40 | 10001 | 120000 | 2 | 0
| InstancedMesh | 60 | 2 | 120000 | … |
| （可选）合并几何 | 60 | 2 | 120000 | … |
| （可选）+LOD | 30 | 9996 | 119940 | … |
## 结论
1. 瓶颈：普通 Mesh 的 Draw Call 过高
2. 优化：InstancedMesh 将 calls 降到 ~1，FPS 提升 10000 倍
3. Spector：与 info.render.calls 一致

## 其它手段（概念 + 是否实测）
合并几何 / LOD / 视锥 / 纹理压缩 / dispose …


## 踩坑
### mesh.count
在 WebGLRenderer 下，mesh.count = 10000 基本不起作用，不会变成一万个不同位置的方块。这个 API 是给 WebGPU + 节点/TSL 实例化 用的，不是 WebGL 里「一万个普通 Mesh」的写法
WebGPURenderer count 只表示「画几次实例」；每个实例的变换还要另配（WebGPU 里用 TSL/instanceMatrix 一类机制）。循环改的是同一个 cube.matrix，最后只剩一个位置

### 销毁
一万个普通 Mesh 时：物体循环摘掉，几何/材质只 dispose 一次（因为共用）。
meshes创建时先存起来，遍历销毁
## 题

### 能说出至少 5 种降低 Draw Call 的方法。

Draw Call = CPU 向 GPU 发的一次「画」指令。目标是：**少几次提交**，不是只减三角形。

1. **建模时合并 Mesh**：大量碎件且不需要单独 `getObjectByName` / 单独动画时，在 DCC 里合成一个物体。
2. **合并几何（mergeGeometries）**：多个静态小 Mesh → 一个大 BufferGeometry，1 次 draw。顶点被复制 1 万份。一个方块单独移动，要改一大段顶点。适合永远不动、形状还可以不一样的装饰
3. **InstancedMesh**：同几何 + 同材质、仅变换不同 → 一次实例化绘制（本示例 1 万立方体的正解）。几何只有 1 份，1 万个矩阵各管一个位置。同形状、同材质、还可能要动时，用这个更合适。
4. **材质合并 / 共享材质**：材质切换也会拆 draw；能共用就共用，或纹理图集（atlas）减少材质种类。
5. **视锥剔除 / 遮挡剔除**：屏外物体不提交（Three.js 默认做视锥剔除；可再加 octree、手动 `visible = false`）。
6. **LOD**：远处换低模，减少「该画」的物体/批次压力（常和合并、实例化一起用）。是同一个物体按远近换模型：近处高模，远处低模。不是拿来摆 1 万个物体的，适合本来就很重的模型
7. **BatchedMesh**（较新）：不同几何也可批次化，适合中等数量、不完全相同的网格。

> 补充：减面数、纹理压缩、降材质复杂度主要省 **GPU 填充/带宽/着色成本**，对「calls 数字」帮助是间接的；定位瓶颈时要和 `renderer.info.render.calls` 分开看。

### 如何优化大量重复物体？

前提：几何相同、材质相同（或极少几种），只是位置/旋转/缩放不同。

1. **首选 `InstancedMesh`**  
   - 1 份 geometry + 1 份 material + N 个实例矩阵  
   - `setMatrixAt(i, matrix)` 写变换，`instanceMatrix.needsUpdate = true`  
   - Draw Call 从约 N 降到约 1（本页注释掉的写法就是对比实验）
2. **不要**循环 `new Mesh` 一万次再 `scene.add`：calls、场景图遍历、矩阵更新都会爆。
3. 若物体还会动：每帧只更新变化实例的矩阵，避免全量重写。
4. 若静态且永不单独动：也可用 **mergeGeometries** 合成一个 Mesh（更极致，但失去单实例控制）。
5. 配合：共享材质、合理 `frustumCulled`、远处 LOD、按需 `count` 裁剪实例数量。
6. 验收：看 `renderer.info.render.calls`、FPS、Spector.js 里真实 `draw*` 次数。

### Three.js 内存泄漏怎么查？

常见泄漏：**dispose 了 Mesh，但 geometry / material / texture 没 dispose**；或离开页面后 `requestAnimationFrame` / 监听器 / 控件还在跑。

**怎么查：**

1. **Chrome Performance / Memory**  
   - 进页 → 操作 → 离开页（触发 `dispose`）→ 再进页，拍几次堆快照对比  
   - 看 `Detached HTMLCanvasElement`、Three 相关对象数量是否只增不减
2. **`renderer.info.memory`**  
   - 看 `geometries` / `textures` 是否在反复进出场景后持续上涨  
   - 本示例每秒 `console.table` 的 Geometries、Textures 就是这个用途
3. **对表检查清单（离开页面必须做）**  
   - `cancelAnimationFrame`  
   - 移除 `resize` 等监听  
   - `controls.dispose()`  
   - 从 scene 移除对象  
   - **共享的** geometry / material：**只 dispose 一次**（本页 `dispose` 里特意强调）  
   - 纹理：`texture.dispose()`，若有 `image`/`source` 也注意释放引用  
   - `renderer.dispose()` + `renderer.forceContextLoss()`（彻底丢页时）
4. **Spector.js / 扩展**  
   - 看是否还有异常 draw、纹理是否越积越多（辅助，不是堆分析主力）

**典型坑：**  
一万个 Mesh 共用一份 geometry/material 时，在循环里对每个 mesh `geometry.dispose()` → 第一次就释放了，后面会坏掉或报错；应「共用则只放一次」。
