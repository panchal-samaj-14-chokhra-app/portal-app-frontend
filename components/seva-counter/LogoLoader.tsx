"use client"

import Image from "next/image"

type Props = {
  text?: string
  size?: "sm" | "md" | "lg"
}

const SIZES = { sm: 48, md: 72, lg: 96 }

export default function LogoLoader({ text = "लोड हो रहा है…", size = "md" }: Props) {
  const px = SIZES[size]
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16">
      <div className="relative" style={{ width: px, height: px }}>
        <div
          className="absolute inset-0 rounded-full border-[3px] border-orange-200 border-t-orange-600 animate-spin"
          style={{ width: px + 16, height: px + 16, top: -8, left: -8 }}
        />
        <Image
          src="/images/main-logo.png"
          alt="Logo"
          width={px}
          height={px}
          className="rounded-full animate-pulse"
          priority
        />
      </div>
      <p className="text-sm font-medium text-orange-700 animate-pulse">{text}</p>
    </div>
  )
}
