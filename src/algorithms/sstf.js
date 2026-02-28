export function sstf(requests, initialHead) {
  const remaining = [...requests]
  const sequence = []
  const path = [initialHead]
  const steps = []

  let current = initialHead
  let totalSeekTime = 0

  while (remaining.length > 0) {
    let bestIndex = 0
    let bestDistance = Math.abs(remaining[0] - current)

    for (let i = 1; i < remaining.length; i++) {
      const distance = Math.abs(remaining[i] - current)
      if (distance < bestDistance || (distance === bestDistance && remaining[i] < remaining[bestIndex])) {
        bestDistance = distance
        bestIndex = i
      }
    }

    const next = remaining.splice(bestIndex, 1)[0]
    totalSeekTime += bestDistance

    steps.push({
      index: steps.length,
      from: current,
      to: next,
      distance: bestDistance,
      cumulative: totalSeekTime,
      isRequest: true,
    })

    sequence.push(next)
    path.push(next)
    current = next
  }

  return {
    name: 'SSTF',
    sequence,
    path,
    totalSeekTime,
    steps,
  }
}

