'use client'

import * as React from 'react'

/**
 * A photo someone uploaded or linked. A dead address shows `fallback` (what the same spot
 * shows with no photo) instead of the browser's broken-image glyph.
 */
export function ContentImage({
  src,
  alt = '',
  fallback = null,
  ...props
}: Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src: string
  fallback?: React.ReactNode
}) {
  // The address that failed, so a new `src` gets its own try.
  const [failed, setFailed] = React.useState<string | null>(null)
  const ref = React.useRef<HTMLImageElement>(null)

  // On a server-rendered page the image can fail before React is there to hear it.
  React.useEffect(() => {
    const img = ref.current
    if (img?.complete && img.naturalWidth === 0) setFailed(src)
  }, [src])

  if (failed === src) return <>{fallback}</>
  return <img ref={ref} src={src} alt={alt} onError={() => setFailed(src)} {...props} />
}
