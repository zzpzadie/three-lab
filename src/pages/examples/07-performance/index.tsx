import { useEffect, useRef, useState } from 'react'
import { createBasicsScene } from './scene'
import '@/styles/layout.css'

export default function BasicsPage() {
  const hostRef = useRef<HTMLDivElement>(null)
  // scene.ts 热更新时递增，触发下面 useEffect 重建场景
  const [sceneVersion, setSceneVersion] = useState(0)

  useEffect(() => {
    if (!import.meta.hot) return
    import.meta.hot.accept('./scene', () => {
      setSceneVersion((v) => v + 1)
    })
  }, [])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const tanglin = createBasicsScene(host)

    return () => {
      tanglin.dispose()
      
      tanglin.renderer.dispose()
      tanglin.renderer.domElement.remove()
      host.replaceChildren()
    }
  }, [sceneVersion])

  return (
    <div className="example-page">
      <div ref={hostRef} className="canvas-host" />
    </div>
  )
}
