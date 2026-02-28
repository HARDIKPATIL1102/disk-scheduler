export function scan(requests, initialHead, diskSize) {
  const maxCylinder = Math.max(diskSize - 1, 0)

  const sorted = [...requests].sort((a, b) => a - b)
  const up = sorted.filter((r) => r >= initialHead)
  const down = sorted.filter((r) => r < initialHead).reverse()

  const sequence = []
  const path = [initialHead]
  const steps = []

  let current = initialHead
  let totalSeekTime = 0

  // Move upward first
  for (const request of up) {
    const distance = Math.abs(request - current)
    totalSeekTime += distance

    steps.push({
      index: steps.length,
      from: current,
      to: request,
      distance,
      cumulative: totalSeekTime,
      isRequest: true,
    })

    sequence.push(request)
    path.push(request)
    current = request
  }

  // Go to end of disk if not already there (SCAN behavior)
  if (current < maxCylinder) {
    const distance = maxCylinder - current
    totalSeekTime += distance
    steps.push({
      index: steps.length,
      from: current,
      to: maxCylinder,
      distance,
      cumulative: totalSeekTime,
      isRequest: false,
    })
    path.push(maxCylinder)
    current = maxCylinder
  }

  // Then move downward servicing remaining requests
  for (const request of down) {
    const distance = Math.abs(request - current)
    totalSeekTime += distance

    steps.push({
      index: steps.length,
      from: current,
      to: request,
      distance,
      cumulative: totalSeekTime,
      isRequest: true,
    })

    sequence.push(request)
    path.push(request)
    current = request
  }

  return {
    name: 'SCAN',
    sequence,
    path,
    totalSeekTime,
    steps,
  }
}

