import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
// import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const createBasicsScene = (host: HTMLDivElement) => {
    
    const scene = new THREE.Scene()
    // 创建立方体（长宽高）
    const geometry = new THREE.BoxGeometry(4, 2, 1)
    
    // 材质
    const material = new THREE.MeshBasicMaterial({ color: 0x00ff00 })
    const meshes: THREE.Mesh[] = []
    // ----方案一：InstancedMesh + setMatrixAt----
    // //1 份几何 + 1 份材质，预留 10000 个实例槽，不是循环 new Mesh 一万次
    // const cubeInstancedMesh = new THREE.InstancedMesh( geometry,material,10000)
    // for (let i = 0; i < 10000; i++) {
    //     const instance = new THREE.Matrix4()
    //     //往这些槽里写位置
    //     instance.makeTranslation(Math.random() * 10 - 5, Math.random() * 10 - 5, Math.random() * 10 - 5)
    //     cubeInstancedMesh.setMatrixAt(i, instance)//给第 i 个实例设世界变换（这里只有平移）
    // }
    // cubeInstancedMesh.instanceMatrix.needsUpdate = true//标记矩阵要上传 GPU
    // scene.add(cubeInstancedMesh)

    // ----方案二：普通 Mesh----
    // for (let i = 0; i < 10000; i++) {
    //     const cube = new THREE.Mesh(geometry, material) // 几何/材质可共用
    //     cube.position.set(
    //       Math.random() * 10 - 5,
    //       Math.random() * 10 - 5,
    //       Math.random() * 10 - 5,
    //     )
    //     scene.add(cube)
    //     meshes.push(cube)
    //   }
    // // ----方案三：合并几何----
    // const parts: THREE.BufferGeometry[] = []
    // for (let i = 0; i < 10000; i++) {
    //   const g = geometry.clone()
    //   //把平移写进顶点坐标
    //   g.applyMatrix4(
    //     new THREE.Matrix4().makeTranslation(
    //       Math.random() * 10 - 5,
    //       Math.random() * 10 - 5,
    //       Math.random() * 10 - 5,
    //     ),
    //   )
    //   parts.push(g)
    // }
    // const merged = mergeGeometries(parts)
    // const mesh = new THREE.Mesh(merged, material)
    // scene.add(mesh)
    // parts.forEach((g) => g.dispose()) // clone 出来的中间几何用完就丢

    // ----方案四：LOD----
    const high = new THREE.BoxGeometry(1, 1, 1, 4, 4, 4) // 近：细分多
    const mid = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1)
    const low = new THREE.BoxGeometry(0.8, 0.8, 0.8, 1, 1, 1) // 远：更粗

    const lods: THREE.LOD[] = []
    for (let i = 0; i < 10000; i++) {
      const lod = new THREE.LOD()
      lod.addLevel(new THREE.Mesh(high, material), 0)  // 距离 < 15
      lod.addLevel(new THREE.Mesh(mid, material), 15)  // 15–40
      lod.addLevel(new THREE.Mesh(low, material), 40)  // ≥ 40
      lod.position.set(
        Math.random() * 80 - 40,
        Math.random() * 80 - 40,
        Math.random() * 80 - 40,
      )
      scene.add(lod)
      lods.push(lod)
    }
    // 创建坐标轴辅助器
    const axesHelper = new THREE.AxesHelper(5)
    scene.add(axesHelper)
    // // 创建网格地面
    // const gridHelper = new THREE.GridHelper(10, 10)
    // scene.add(gridHelper)

    
    // 创建透视相机（宽高比用挂载容器，不要用整窗，页面上方还有返回链接）
    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000)
    camera.position.set(5, 5, 5); //相机位置
    camera.lookAt(0, 0, 0);   //相机观察位置
    
    // 创建渲染器
    const renderer = new THREE.WebGLRenderer()
    host.appendChild(renderer.domElement)

    // 窗口自适应,监听 resize 事件, 更新相机和渲染器
    const resize = () => {
        const w = host.clientWidth;
        const h = host.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix(); // 改了 aspect 后必须调用，否则投影矩阵不更新
        renderer.setSize(w, h);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    };
    resize(); // 初始化时先同步一次尺寸
    window.addEventListener('resize', resize);

    // 动画循环
    const timer = new THREE.Timer();
    timer.connect(document); // 切走标签页时避免 delta 突然很大
    let frameId = 0;
    let frames = 0
    let windowStart = performance.now()
    const samples: number[] = []
    
    function AnimationLoop(timestamp?: number) {
      timer.update(timestamp)
      renderer.render(scene, camera)
    
      frames++
      const elapsed = performance.now() - windowStart
      if (elapsed >= 1000) {
        const fps = (frames * 1000) / elapsed
        samples.push(fps)
        console.table({
          FPS: fps.toFixed(1),
          DrawCalls: renderer.info.render.calls,
          Triangles: renderer.info.render.triangles
        })
        frames = 0
        windowStart = performance.now()
      }
      frameId = requestAnimationFrame(AnimationLoop)
    }
    AnimationLoop();

    // 创建轨道控制器,可以拖动鼠标旋转相机
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;//启用阻尼
    controls.dampingFactor = 0.25;//阻尼系数
    controls.enableZoom = true;//启用缩放
    controls.enablePan = true;//启用平移
    controls.enableRotate = true;//启用旋转
    const dispose = () => {
        cancelAnimationFrame(frameId);
        window.removeEventListener('resize', resize);
        controls.dispose();

        for (const mesh of meshes) {
            scene.remove(mesh)
            // 不要在这里 geometry.dispose() / material.dispose()
            // 一万个共用同一份，dispose 一万次会出问题
          }
          meshes.length = 0
          geometry.dispose()   // 只一次
          material.dispose()   // 只一次
    };

    return { scene, camera, renderer, controls, dispose }
}

export { createBasicsScene }