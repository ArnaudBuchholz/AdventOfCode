require('../challenge')(function * ({
  lines,
  verbose
}) {
  const values = []
  const count = []
  for (const line of lines) {
    const value = Number(line)
    const pos = values.indexOf(value)
    if (pos === -1) {
      count[values.length] = 1
      values.push(value)
    } else {
      ++count[pos]
    }
  }

  const indexes = Array.from(values).map((_, index) => index)
  if (verbose) {
    console.log(indexes)
  }

  const indexesSortedPerCountDesc = indexes.toSorted((a, b) => count[b] - count[a])
  const mostCommonIds = indexesSortedPerCountDesc.map(index => values[index])

  // Most common
  const [mc0, mc1, mc2] = mostCommonIds
  yield mc0 * mc1 * mc2

  // Lest common
  const [lc0, lc1, lc2] = mostCommonIds.toReversed()
  yield lc0 * lc1 * lc2
})
