export function fcfs(requests, initialHead) {
  const sequence = []
  const path = [initialHead]
  const steps = []

  let current = initialHead
  let totalSeekTime = 0

  for (const request of requests) {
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
    name: 'FCFS',
    sequence,
    path,
    totalSeekTime,
    steps,
  }
}

