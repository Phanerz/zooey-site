'use client'

import dynamic from 'next/dynamic'

const ZooeyOverlay = dynamic(
  () => import('@/components/ZooeyOverlay'),
  { ssr: false, loading: () => null },
)

const DesktopScene = dynamic(
  () => import('@/components/DesktopScene'),
  { ssr: false, loading: () => null },
)

export default function Home() {
  return (
    <main className="relative w-full min-h-screen bg-[#0a0e1a]">
      <DesktopScene />
      <ZooeyOverlay />
    </main>
  )
}
