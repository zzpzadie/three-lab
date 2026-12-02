import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutlinePass } from 'three/examples/jsm/postprocessing/OutlinePass.js';
const createBasicsScene = (host: HTMLDivElement) => {
    let dissolveMaterials: THREE.ShaderMaterial[] = []
    const scene = new THREE.Scene()
    
    // 创建坐标轴辅助器
    const axesHelper = new THREE.AxesHelper(5)
    scene.add(axesHelper)

    
    // 创建透视相机（宽高比用挂载容器，不要用整窗，页面上方还有返回链接）
    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000)
    camera.position.set(-1, 1, 10); //相机位置
    camera.lookAt(0, 0, 0);   //相机观察位置
    
    // 创建渲染器
    const renderer = new THREE.WebGLRenderer()
    host.appendChild(renderer.domElement)
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera))
    const outlinePass = new OutlinePass(
      new THREE.Vector2(host.clientWidth, host.clientHeight),
      scene,
      camera,
    )
    composer.addPass(outlinePass)

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(host.clientWidth, host.clientHeight),
      1.0,
      0.0,
      0.0,
    )
    bloomPass.threshold = 0.85  // 只有很亮的才泛
    bloomPass.strength = 0.2
    bloomPass.radius = 0.2
    bloomPass.enabled = false// 默认关
    composer.addPass(bloomPass)
    // PlaneGeometry(10, 10) 只有 4 个点，顶点再怎么算也不出波浪
    const geometry = new THREE.PlaneGeometry(64, 64, 64, 64)
    // 水面：平面 + 自定义 vertex 起伏 + fragment 折射/高光

    // 水面顶点着色器代码
    const vertexShader = `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vWorldPos;

        void main() {
            vUv = uv;
            vec3 pos = position;
            // 两列波叠加，本地 z 起伏
            float wave =
                sin(pos.x * 1.5 + uTime * 1.2) * 0.12 +
                sin(pos.y * 1.2 + uTime * 0.9) * 0.08;
            pos.z += wave;

            // 简易法线（后面高光要用）
            float dx = cos(pos.x * 1.5 + uTime * 1.2) * 1.5 * 0.12;
            float dy = cos(pos.y * 1.2 + uTime * 0.9) * 1.2 * 0.08;
            vNormal = normalize(normalMatrix * normalize(vec3(-dx, -dy, 1.0)));

            vec4 world = modelMatrix * vec4(pos, 1.0);
            vWorldPos = world.xyz;
            gl_Position = projectionMatrix * viewMatrix * world;
        }
    `
    // 水面片元着色器代码
    const fragmentShader = `
       uniform float uTime;
        uniform sampler2D uEnv; // 可选：天空/底图；没有就用纯色
        varying vec2 vUv;
        varying vec3 vNormal;// 是 
        varying vec3 vWorldPos;

        void main() {
            vec3 N = normalize(vNormal);//表面朝哪（顶点传来的法线）
            vec3 V = normalize(cameraPosition - vWorldPos); // 像素指向相机（cameraPosition - vWorldPos，Three 注入）

            // 假折射：用法线/时间扭一点 UV
            vec2 distort = N.xy * 0.08 + vec2(uTime * 0.02, 0.0);
            // vec3 refractColor = texture2D(uEnv, vUv + distort).rgb;
            vec3 refractColor = vec3(0.05, 0.25, 0.35);

            // 高光（半兰伯特式）
            vec3 L = normalize(vec3(0.4, 0.8, 0.3));//假装有一盏太阳（手写方向向量）
            float spec = pow(max(dot(reflect(-L, N), V), 0.0), 64.0);

            // 边缘更亮（Fresnel）
            float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

            vec3 water = mix(vec3(0.02, 0.18, 0.28), refractColor, 0.55);
            water += spec * vec3(0.9);
            water += fresnel * vec3(0.35, 0.5, 0.6);

            gl_FragColor = vec4(water, 0.85);
        }
    `
    const material = new THREE.ShaderMaterial({
    vertexShader: vertexShader,// 顶点着色器
    fragmentShader: fragmentShader,// 片元着色器
    uniforms: { uTime: { value: 0 } },
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.5,
    });
    const cube = new THREE.Mesh(geometry, material);
    // 旋转平面，使水面朝向地面，顶点里的 position 还在本地 XY（z 是厚度方向），起伏应改本地 z，不是世界 Y
    cube.rotation.x = -Math.PI / 2
    scene.add(cube)


    //水内鹅卵石，曲面

    // const stoneGeometry = new THREE.SphereGeometry(0.5, 16, 16)
    // const stoneMaterial = new THREE.ShaderMaterial({
    //     uniforms: {
    //         dissolveMap: {
    //             value: new THREE.TextureLoader().load(`https://z2586300277.github.io/3d-file-server/` + "threeExamples/shader/tex2.png")
    //         },
    //         color: {
    //             value: new THREE.Color(1, 0, 0)
    //         },
    //         time: {
    //             value: 0
    //         },
    //         flag: {
    //             value: true
    //         }
    //     },
    //     vertexShader: `    varying vec2 vUv;
    //         varying vec3 worldPos;
    //         void main() {
    //             vUv = uv;
    //             worldPos = (modelMatrix * vec4(position, 1.0)).xyz;
    //             gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    //     }`,
    //     fragmentShader: `
    //         varying vec2 vUv;
    //         uniform sampler2D dissolveMap;
    //         uniform float time;
    //         varying vec3 worldPos;
    //         uniform bool flag;
    //         void main() {
    //             float bottom = -2.0;
    //             float top = 2.0;
    //             float yScale = (worldPos.y - bottom)/(top - bottom);
            
    //             vec4 basecolor = vec4(0.45, 0.42, 0.38, 1.0); // 鹅卵石灰
                
    //             //float t = 1. - fract(time);
    //             float t;
    //             if(flag) {
    //             t = fract(time);
    //             }else {
    //             t = 1. - fract(time);
    //             }
                
    //             float h = texture2D( dissolveMap, vUv).r;

    //             float dissolveWidth = 4.0; // 值越大越窄

    //             float condition_if_1 = step(h + yScale*dissolveWidth, t*(dissolveWidth + 1.0) + 0.04);
    //             float condition_if_2 = step(h + yScale*dissolveWidth, t*(dissolveWidth + 1.0));
    //             basecolor = mix(basecolor, vec4(1.0 ,1.0 , 0.0, 1.0), condition_if_1 );
    //             basecolor = basecolor * (1. - condition_if_2);
                
    //             gl_FragColor = basecolor;
    //         }
    //     `,
    //     side: THREE.DoubleSide,
    //     transparent: true,
    //     opacity: 0.5,
    //     });
    // dissolveMaterials.push(stoneMaterial)
    // const stone = new THREE.Mesh(stoneGeometry, stoneMaterial)
    // stone.position.set(2.5, -0.125, 2.5)
    // const light = new THREE.DirectionalLight(0xffffff, 1)
    // light.position.set(1, 1, 1)
    // light.castShadow = true
    // // scene.add(light)
    // scene.add(stone)
    const STONE_Y = -0.02 // 与水面同一高度，略沉一点
    const stones: THREE.Mesh[] = []
    
    for (let i = 0; i < 10; i++) {
      const geo = new THREE.SphereGeometry(Math.random() * 0.25, 16, 16)
    
      // 形状随机：各轴缩放压扁/拉长
      const sx = 0.7 + Math.random() * 0.9
      const sy = 0.35 + Math.random() * 0.45 // 偏扁才像鹅卵石
      const sz = 0.7 + Math.random() * 0.9
      geo.scale(sx, sy, sz)
    
      const mat = new THREE.ShaderMaterial({
        uniforms: {
        dissolveMap: {
            value: new THREE.TextureLoader().load(`https://z2586300277.github.io/3d-file-server/` + "threeExamples/shader/tex2.png")
        },
          color: {
            value: new THREE.Color().setHSL(
              0.05 + Math.random() * 0.08, // 偏灰褐
              0.05 + Math.random() * 0.15,
              0.25 + Math.random() * 0.35,
            ),
          },
          time: { value: 0 },
          flag: { value: true },
          uBloomBoost: { value: 0 },
        },
            vertexShader: `    varying vec2 vUv;
            varying vec3 worldPos;
            void main() {
                vUv = uv;
                worldPos = (modelMatrix * vec4(position, 1.0)).xyz;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
                fragmentShader: `
            varying vec2 vUv;
            uniform sampler2D dissolveMap;
            uniform float time;
            varying vec3 worldPos;
            uniform bool flag;
            uniform vec3 color;
            uniform float uBloomBoost;
            void main() {
                float bottom = -2.0;
                float top = 2.0;
                float yScale = (worldPos.y - bottom)/(top - bottom);
            
                vec4 basecolor = vec4(color, 1.0); // 鹅卵石灰
                
                //float t = 1. - fract(time);
                float t;//t 就是溶解进度：0 = 还没溶，1 = 溶完
                if(flag) {
                t = fract(time);//取小数部分
                }else {
                t = 1. - fract(time);
                }
                
                float h = texture2D( dissolveMap, vUv).r;

                float dissolveWidth = 4.0; // 值越大越窄

                float condition_if_1 = step(h + yScale*dissolveWidth, t*(dissolveWidth + 1.0) + 0.04);
                float condition_if_2 = step(h + yScale*dissolveWidth, t*(dissolveWidth + 1.0));
                basecolor = mix(basecolor, vec4(1.0 ,1.0 , 0.0, 1.0), condition_if_1 );
                basecolor = basecolor * (1. - condition_if_2);
                basecolor.rgb += vec3(1.2) * uBloomBoost;
                gl_FragColor = basecolor;
            }
        `,
      })
    
      // 片元里要有：uniform vec3 color;  vec4 basecolor = vec4(color, 1.0);
      const mesh = new THREE.Mesh(geo, mat)
      // 位置随机，高度固定（水面在 y≈0 时）
      const range = 20 // 按你 PlaneGeometry 边长改，别出水面
      mesh.position.set(
        (Math.random() - 0.5) * range,
        STONE_Y,
        (Math.random() - 0.5) * range,
      )
      mesh.rotation.y = Math.random() * Math.PI * 2
    
      dissolveMaterials.push(mat)
      stones.push(mesh)
      scene.add(mesh)
    }
    // 操作一：溶解：点一下鹅卵石，noise 溶解消失/出现（补「溶解」）
    function updateMaterial() {
        for (const mesh of stones) {
            if (!mesh.userData.dissolving) continue
            const m = mesh.material as THREE.ShaderMaterial
            m.uniforms.time.value += 0.005
            if (m.uniforms.time.value >= 1) {
              m.uniforms.time.value = 1          // 停在溶完，或改成 0 并 flip flag 做长回
              mesh.userData.dissolving = false   // 停掉推进
              m.uniforms.uBloomBoost.value = 0
              outlinePass.selectedObjects = []
            }
          }
    }
    //溶解操作
    function dissolve(hit: THREE.Intersection<THREE.Mesh>) {
        const mesh = hit.object as THREE.Mesh
        const mat = mesh.material as THREE.ShaderMaterial
        mat.uniforms.time.value = 0
        mat.uniforms.flag.value = true
        mesh.userData.dissolving = true 
    }
    // 操作二：描边高亮：选中时 rim / Fresnel 描边（补「描边」）
    function highlight(hit: THREE.Intersection<THREE.Mesh>) {
        const mesh = hit.object as THREE.Mesh
        // const mat = mesh.material as THREE.ShaderMaterial
        // mat.uniforms.highlight.value = true
        outlinePass.selectedObjects = [mesh]
    }

    // 操作三：Bloom：发光边缘或能量核走 EffectComposer + UnrealBloomPass（补后处理）
    function bloom(hit: THREE.Intersection) {
      // 先清掉其它石头的高亮
      for (const s of stones) {
        const m = s.material as THREE.ShaderMaterial
        if (m.uniforms.uBloomBoost) m.uniforms.uBloomBoost.value = 0
      }
      const mat = (hit.object as THREE.Mesh).material as THREE.ShaderMaterial
      // bloomPass.enabled = true
      mat.uniforms.uBloomBoost.value = 1  // 片元里把颜色乘亮，或溶边加白
    }
    const handleClick = (event: MouseEvent) => {
        console.log('handleClick')
        const px = event.offsetX;
        const py = event.offsetY;
        //屏幕坐标px、py转标准设备坐标x、y
        //width、height表示canvas画布宽高度
        const x = (px / host.clientWidth) * 2 - 1;
        const y = -(py / host.clientHeight) * 2 + 1;
        const mouse = new THREE.Vector2(x, y)
        const raycaster = new THREE.Raycaster()
        raycaster.setFromCamera(mouse, camera)
        const hits = raycaster.intersectObjects(stones, false)
        console.log('hits', hits)
        if (hits.length === 0) return
        // 点中鹅卵石：重置/触发选择mesh材料进行溶解
        const hit = hits[0]
        bloom(hit as THREE.Intersection<THREE.Mesh>)
        highlight(hit as THREE.Intersection<THREE.Mesh>)
        dissolve(hit as THREE.Intersection<THREE.Mesh>)
      }



    // 窗口自适应,监听 resize 事件, 更新相机和渲染器
    const resize = () => {
        const w = host.clientWidth;
        const h = host.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix(); // 改了 aspect 后必须调用，否则投影矩阵不更新
        renderer.setSize(w, h);
        composer.setSize(w, h)
        outlinePass.setSize(w, h)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    };
    resize(); // 初始化时先同步一次尺寸
    window.addEventListener('resize', resize);

    // 动画循环
    const timer = new THREE.Timer();
    timer.connect(document); // 切走标签页时避免 delta 突然很大
    let frameId = 0;
    function AnimationLoop(timestamp?: number) {
        timer.update(timestamp);
        material.uniforms.uTime.value = timer.getElapsed()
        updateMaterial()   // ← 每帧调用
      
        // const spt = timer.getDelta() * 1000;//毫秒,速度跟帧率绑定
        material.uniforms.uTime.value = timer.getElapsed()
        // renderer.render(scene, camera); //执行渲染操作
        composer.render();
        frameId = requestAnimationFrame(AnimationLoop);//请求再次执行渲染函数AnimationLoop，渲染下一帧
    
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
        dissolveMaterials.forEach(m => {
            m.dispose()
        })
        
      cube.geometry.dispose()
      cube.material.dispose()
    };

    return { scene, camera, renderer, cube, controls, dispose ,handleClick}
}

export { createBasicsScene }