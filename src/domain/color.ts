const INK = '#1e2545'

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Users pick any tag color, so the text color follows WCAG contrast. */
export function textColorOn(background: string): string {
  const base = luminance(background) + 0.05
  return 1.05 / base > base / (luminance(INK) + 0.05) ? '#ffffff' : INK
}
