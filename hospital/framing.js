// Survey coordinates of the low wings, canopy, central block and ward tower.
// Keep the real footprint instead of fitting a sphere around the whole city.
const envelope = [
  [-205, -155, 65, 119, -1, 16],
  [-156, -81, 67, 152, -1, 17],
  [-81, 19, 56, 152, -1, 20],
  [19, 69, 66, 147, -1, 57],
  [69, 132, 65, 146, -1, 20]
]
const rad = Math.PI / 180
export function frameSite(width, height, availableWidth, availableHeight) {
  const shape = availableWidth / availableHeight
  const t = Math.min(1, Math.max(0, (shape - .63) / 1.63))
  const azimuth = (-61 + 46 * t) * rad
  const amplitude = (4.5 + 5.5 * t) * rad
  const elevation = (43 - 24 * t) * rad
  const ce = Math.cos(elevation), se = Math.sin(elevation)
  const tan = .32 / Math.max(1, width / height / 1.8)
  const sx = tan * availableWidth / height, sy = tan * availableHeight / height
  // Solve all four frustum planes along the entire arc. Reuse one fixed
  // radius, so the building never pulses in size or drifts under the UI.
  let radius = 0
  const aim = [-40 - 9 * t, 102, 11]
  for (let step = -8; step <= 8; step++) {
    const bearing = azimuth + step * amplitude / 8
    const c = Math.cos(bearing), s = Math.sin(bearing)
    for (const [left, right, front, back, bottom, top] of envelope) {
      for (const x of [left, right]) for (const y of [front, back]) for (const z of [bottom, top]) {
        const dx = x - aim[0], dy = y - aim[1], dz = z - aim[2]
        const toward = dx * s - dy * c
        const depth = toward * ce + dz * se
        const u = dx * c + dy * s, v = dz * ce - toward * se
        radius = Math.max(radius, depth + Math.abs(u) / sx, depth + Math.abs(v) / sy)
      }
    }
  }
  const distance = radius * 1.015
  return {
    aim, fov: 2 * Math.atan(tan) / rad,
    position(phase) {
      const angle = azimuth + amplitude * Math.sin(phase)
      return [aim[0] + distance * ce * Math.sin(angle),
        aim[1] - distance * ce * Math.cos(angle), aim[2] + distance * se]
    }
  }
}
