import { useEffect, useRef, useState } from 'react'
import { createBrizerPlayScene } from './scene'
import '@/styles/layout.css'

export default function BrizerPlayPage() {
  const hostRef = useRef<HTMLDivElement>(null)
  const [sceneVersion, setSceneVersion] = useState(0)

  useEffect(() => {
    if (!import.meta.hot) return
    const bump = () => setSceneVersion((v) => v + 1)
    import.meta.hot.accept('./scene', bump)
    import.meta.hot.accept('./createZadieModel', bump)
  }, [])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const scene = createBrizerPlayScene(host)

    return () => {
      scene.dispose()
      scene.renderer.dispose()
      scene.renderer.domElement.remove()
      host.replaceChildren()
    }
  }, [sceneVersion])

  return (
    <div className="example-page">
      <div ref={hostRef} className="canvas-host" />
    </div>
  )
}
