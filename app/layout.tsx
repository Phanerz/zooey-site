import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { DM_Mono } from 'next/font/google'
import './globals.css'

const supercharge = localFont({
  src: [
    { path: './fonts/superchargestraight.ttf', style: 'normal', weight: '400' },
    { path: './fonts/superchargeital.ttf',     style: 'italic', weight: '400' },
  ],
  variable: '--font-display',
  display: 'swap',
})

const superchargeDesktop = localFont({
  src: './fonts/superchargehalf.ttf',
  variable: '--font-desktop',
  display: 'swap',
})

const dmMono = DM_Mono({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  variable: '--font-dm-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Zooey — Intelligence That Lives on Your Desktop',
  description: 'Zooey is an AI desktop assistant that understands your workflow, adapts to your world, and gets things done while you focus on what matters.',
  openGraph: {
    title: 'Zooey — AI Desktop Assistant',
    description: 'Intelligence that lives on your desktop.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${supercharge.variable} ${superchargeDesktop.variable} ${dmMono.variable}`}>
      <body>{children}</body>
    </html>
  )
}
