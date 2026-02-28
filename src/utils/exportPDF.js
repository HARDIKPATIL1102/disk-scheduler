import { jsPDF } from 'jspdf'

/**
 * Build chart data for PDF bar chart (same structure as buildChartData in App)
 */
function buildChartDataForPDF(steps) {
  return steps.map((step) => ({
    duration: step.distance,
    label: `${step.from} → ${step.to}`,
  }))
}

/**
 * Draw a simple bar chart on the PDF
 */
function drawGanttChart(doc, chartData, startX, startY, width, height) {
  if (!chartData || chartData.length === 0) return startY

  const maxDuration = Math.max(...chartData.map((d) => d.duration), 1)
  const barGap = 2
  const barWidth = Math.max((width - (chartData.length - 1) * barGap) / chartData.length, 2)
  const chartHeight = height - 15

  doc.setFontSize(9)
  doc.setFont(undefined, 'bold')
  doc.text('Gantt Chart — Head Movement per Step', startX, startY)
  startY += 8

  doc.setFont(undefined, 'normal')
  doc.setFontSize(8)

  for (let i = 0; i < chartData.length; i++) {
    const d = chartData[i]
    const barHeight = (d.duration / maxDuration) * chartHeight
    const x = startX + i * (barWidth + barGap)
    const y = startY + chartHeight - barHeight

    doc.setFillColor(56, 189, 248)
    doc.rect(x, y, barWidth, barHeight, 'F')

    if (barWidth >= 8 && i % 2 === 0) {
      doc.setFontSize(6)
      doc.text(String(d.duration), x + barWidth / 2 - 2, y - 1, { align: 'center' })
      doc.setFontSize(8)
    }
  }

  doc.setDrawColor(100, 116, 139)
  doc.setLineWidth(0.2)
  doc.line(startX, startY, startX + width, startY)
  doc.line(startX, startY + chartHeight, startX + width, startY + chartHeight)

  return startY + height
}

/**
 * Wrap long text into multiple lines
 */
function wrapText(doc, text, x, y, maxWidth, lineHeight = 5) {
  const lines = doc.splitTextToSize(text, maxWidth)
  lines.forEach((line) => {
    doc.text(line, x, y)
    y += lineHeight
  })
  return y
}

/**
 * Export results to PDF
 */
export function exportToPDF({
  results,
  initialHead,
  diskSize,
  requestQueue,
  chartData = [],
}) {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 20
  let y = 20

  // Title
  doc.setFontSize(20)
  doc.setFont(undefined, 'bold')
  doc.setTextColor(30, 41, 59)
  doc.text('Disk Scheduling Algorithm Results', pageWidth / 2, y, { align: 'center' })
  y += 10

  // Timestamp
  doc.setFontSize(9)
  doc.setFont(undefined, 'normal')
  doc.setTextColor(100, 116, 139)
  doc.text(
    `Generated: ${new Date().toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })}`,
    pageWidth / 2,
    y,
    { align: 'center' }
  )
  y += 18

  doc.setTextColor(30, 41, 59)

  if (results.mode === 'single') {
    // Algorithm name
    doc.setFontSize(14)
    doc.setFont(undefined, 'bold')
    doc.text(`Algorithm: ${results.algo}`, margin, y)
    y += 12

    // Input parameters
    doc.setFontSize(10)
    doc.setFont(undefined, 'bold')
    doc.text('Input Parameters', margin, y)
    y += 6
    doc.setFont(undefined, 'normal')
    doc.text(`Initial head position: ${initialHead}`, margin, y)
    y += 6
    doc.text(`Disk size: ${diskSize} cylinders`, margin, y)
    y += 6
    doc.text(`Request queue: [${requestQueue}]`, margin, y)
    y += 12

    // Results
    const run = results.run
    const avgSeek =
      run.sequence.length > 0
        ? (run.totalSeekTime / run.sequence.length).toFixed(2)
        : '0.00'

    doc.setFont(undefined, 'bold')
    doc.text('Results', margin, y)
    y += 6
    doc.setFont(undefined, 'normal')
    doc.text(`Total seek time: ${run.totalSeekTime} cylinders`, margin, y)
    y += 6
    doc.text(`Average seek time: ${avgSeek} cylinders`, margin, y)
    y += 6
    doc.text(`Requests served: ${run.sequence.length}`, margin, y)
    y += 6
    doc.text(`Sequence visited: [${run.sequence.join(' → ')}]`, margin, y)
    y += 14

    // Gantt chart
    const data = chartData.length > 0 ? chartData : buildChartDataForPDF(run.steps)
    if (data.length > 0) {
      const chartWidth = pageWidth - 2 * margin
      const chartHeight = 50
      y = drawGanttChart(doc, data, margin, y, chartWidth, chartHeight)
      y += 10
    }
  } else {
    // Compare mode
    doc.setFontSize(14)
    doc.setFont(undefined, 'bold')
    doc.text('Comparison of All Algorithms', margin, y)
    y += 12

    // Input parameters
    doc.setFontSize(10)
    doc.setFont(undefined, 'bold')
    doc.text('Input Parameters', margin, y)
    y += 6
    doc.setFont(undefined, 'normal')
    doc.text(`Initial head position: ${initialHead}`, margin, y)
    y += 6
    doc.text(`Disk size: ${diskSize} cylinders`, margin, y)
    y += 6
    doc.text(`Request queue: [${requestQueue}]`, margin, y)
    y += 14

    // Comparison table
    doc.setFont(undefined, 'bold')
    doc.setFontSize(10)
    doc.text('Comparison Table', margin, y)
    y += 8

    const colWidths = [28, 38, 38, 28, pageWidth - 2 * margin - 132]
    const headers = ['Algorithm', 'Total Seek', 'Avg Seek', 'Requests', 'Sequence']

    doc.setFontSize(9)
    doc.setFillColor(241, 245, 249)
    doc.rect(margin, y - 5, pageWidth - 2 * margin, 8, 'F')
    let x = margin + 2
    headers.forEach((h, i) => {
      doc.text(h, x, y)
      x += colWidths[i]
    })
    y += 10

    doc.setFont(undefined, 'normal')
    doc.setFontSize(8)

    const algos = ['FCFS', 'SSTF', 'SCAN']
    algos.forEach((algo) => {
      const run = results.runs[algo]
      if (!run) return

      const avg =
        run.sequence.length > 0
          ? (run.totalSeekTime / run.sequence.length).toFixed(2)
          : '0.00'
      const seq = run.sequence.join(' → ')
      const seqDisplay = seq.length > 45 ? seq.substring(0, 42) + '...' : seq

      x = margin + 2
      doc.setFont(undefined, 'bold')
      doc.text(algo, x, y)
      x += colWidths[0]
      doc.setFont(undefined, 'normal')
      doc.text(String(run.totalSeekTime), x, y)
      x += colWidths[1]
      doc.text(avg, x, y)
      x += colWidths[2]
      doc.text(String(run.sequence.length), x, y)
      x += colWidths[3]
      doc.text(seqDisplay, x, y)
      y += 7
    })

    y += 10

    // Summary bar chart comparing total seek times
    doc.setFont(undefined, 'bold')
    doc.setFontSize(10)
    doc.text('Total Seek Time Comparison', margin, y)
    y += 8

    const maxSeek = Math.max(
      ...algos.map((a) => results.runs[a]?.totalSeekTime ?? 0),
      1
    )
    const barChartWidth = pageWidth - 2 * margin - 40
    const barHeight = 6
    const barGap = 4

    doc.setFont(undefined, 'normal')
    doc.setFontSize(8)
    algos.forEach((algo) => {
      const run = results.runs[algo]
      if (!run) return
      const w = (run.totalSeekTime / maxSeek) * barChartWidth
      doc.setFillColor(56, 189, 248)
      doc.rect(margin + 35, y - 4, w, barHeight, 'F')
      doc.text(algo, margin, y)
      doc.text(`${run.totalSeekTime} cyl`, margin + 40 + barChartWidth, y)
      y += barHeight + barGap
    })

    y += 12

    // Full sequences per algorithm
    doc.setFont(undefined, 'bold')
    doc.setFontSize(10)
    doc.text('Detailed Sequences', margin, y)
    y += 8

    doc.setFont(undefined, 'normal')
    doc.setFontSize(8)
    algos.forEach((algo) => {
      const run = results.runs[algo]
      if (!run) return
      if (y > pageHeight - 25) {
        doc.addPage()
        y = 20
      }
      doc.setFont(undefined, 'bold')
      doc.text(`${algo}:`, margin, y)
      doc.setFont(undefined, 'normal')
      y = wrapText(
        doc,
        `[${run.sequence.join(' → ')}]`,
        margin + 5,
        y + 4,
        pageWidth - 2 * margin - 5,
        5
      )
      y += 4
    })
  }

  doc.save(
    `disk-scheduling-${results.mode === 'single' ? results.algo.toLowerCase() : 'comparison'}-${Date.now()}.pdf`
  )
}
