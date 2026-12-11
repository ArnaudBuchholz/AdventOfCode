require('../challenge')(function * ({
  lines,
  assert,
  verbose
}) {
  const instructions = lines.map((line, lineIndex) => {
    const match = /acc = ((?:-?\d+)|acc) ([-+]) ((?:-?\d+)|acc)(?: if acc ([<>]) (-?\d+))?/.exec(line)
    assert.ok(match, `@${lineIndex} parsing`)
    const [, accOrNumber1, sign, accOrNumber2, lowerOrGreater, rawComparison] = match
    return { accOrNumber1, sign, accOrNumber2, lowerOrGreater, comparison: Number(rawComparison), lineIndex }
  })

  let acc = 2026
  for (const { accOrNumber1, sign, accOrNumber2, lowerOrGreater, comparison, lineIndex } of instructions) {
    if (lowerOrGreater) {
      let skip = false
      if (lowerOrGreater === '<') {
        skip = acc >= comparison
      } else {
        assert.strictEqual(lowerOrGreater, '>', `@${lineIndex}`)
        skip = acc <= comparison
      }
      if (skip) {
        if (verbose) {
          console.log(`@${lineIndex}`, accOrNumber1, sign, accOrNumber2, lowerOrGreater, comparison, acc, 'skipped')
        }
        continue
      }
    }

    const previousAcc = acc
    let value1
    let value2
    if (accOrNumber1 === 'acc') {
      assert.notStrictEqual(accOrNumber2, 'acc', `@${lineIndex} acc = acc...`)
      value1 = acc
      value2 = Number(accOrNumber2)
    } else {
      assert.strictEqual(accOrNumber2, 'acc', `@${lineIndex} acc = number +- acc...`)
      value1 = Number(accOrNumber1)
      value2 = acc
    }
    if (sign === '+') {
      acc = value1 + value2
    } else {
      assert.strictEqual(sign, '-', `@${lineIndex} acc = value1 - value2...`)
      acc = value1 - value2
    }

    if (verbose) {
      console.log(`@${lineIndex}`, accOrNumber1, sign, accOrNumber2, lowerOrGreater, comparison, previousAcc, '=>', acc)
    }
  }
  yield acc

  const normalize = (intervals) => {
    const merged = []
    for (const [from, to] of intervals.filter(([from, to]) => from <= to).sort(([a], [b]) => a - b)) {
      const last = merged[merged.length - 1]
      if (last && from <= last[1] + 1) {
        last[1] = Math.max(last[1], to)
      } else {
        merged.push([from, to])
      }
    }
    return merged
  }

  const count = (intervals) => intervals.reduce((total, [from, to]) => total + (to - from + 1), 0)

  let ranges = [[2026, 2026]]
  for (let index = instructions.length - 1; index >= 0; --index) {
    const { accOrNumber1, sign, accOrNumber2, lowerOrGreater, comparison, lineIndex } = instructions[index]

    let invertOp
    let constant
    if (accOrNumber1 === 'acc') {
      invertOp = false
      constant = sign === '+' ? Number(accOrNumber2) : -Number(accOrNumber2)
    } else {
      if (sign === '+') {
        invertOp = false
        constant = Number(accOrNumber1)
      } else {
        invertOp = true
        constant = Number(accOrNumber1)
      }
    }

    const previous = []
    for (const [from, to] of ranges) {
      // If the instruction has been executed
      let ranFrom = invertOp ? constant - to : from - constant
      let ranTo = invertOp ? constant - from : to - constant
      if (lowerOrGreater === '<') {
        ranTo = Math.min(ranTo, comparison - 1)
      } else if (lowerOrGreater === '>') {
        ranFrom = Math.max(ranFrom, comparison + 1)
      }
      previous.push([ranFrom, ranTo])

      // If the instruction has been skipped
      if (lowerOrGreater === '<') {
        previous.push([Math.max(from, comparison), to])
      } else if (lowerOrGreater === '>') {
        previous.push([from, Math.min(to, comparison)])
      }
    }
    ranges = normalize(previous)

    if (verbose) {
      console.log(`@${lineIndex}`, ranges.length, 'ranges', count(ranges), 'candidates')
    }
  }
  yield count(ranges)
})
