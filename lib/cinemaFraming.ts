/** Bucket mouth coordinates in the 1672 x 941 finale artwork. */
export const FIREWORK_MOUTHS = [[75, 805], [193, 805], [1342, 795], [1449, 794]] as const

export function imagePointToViewport(x: number, y: number, imageWidth: number, imageHeight: number, rect: { left: number; top: number; width: number; height: number }) {
  const scale = Math.max(rect.width / imageWidth, rect.height / imageHeight)
  return { x: rect.left + (rect.width - imageWidth * scale) / 2 + x * scale, y: rect.top + (rect.height - imageHeight * scale) / 2 + y * scale }
}
