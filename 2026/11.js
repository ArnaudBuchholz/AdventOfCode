require('../challenge')(function * ({
  lines,
  assert,
  verbose
}) {
  let acc = 2026
  for (const [lineIndex, line] of Object.entries(lines)) {
    const match = /acc = ((?:-?\d+)|acc) ([-+]) ((?:-?\d+)|acc)(?: if acc ([<>]) (-?\d+))?/.exec(line)
    assert.ok(match, `@${lineIndex} parsing`)
    const [, accOrNumber1, sign, accOrNumber2, lowerOrGreater, rawComparison] = match

    if (lowerOrGreater) {
      const comparison = Number(rawComparison)
      let skip = false
      if (lowerOrGreater === '<') {
        skip = acc >= comparison
      } else {
        assert.strictEqual(lowerOrGreater, '>', `@${lineIndex}`)
        skip = acc <= comparison
      }
      if (skip) {
        if (verbose) {
          console.log('@{lineIndex}', accOrNumber1, sign, accOrNumber2, lowerOrGreater, rawComparison, acc, 'skipped')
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
      console.log('@{lineIndex}', accOrNumber1, sign, accOrNumber2, lowerOrGreater, rawComparison, previousAcc, '=>', acc)
    }
  }
  yield acc
})
