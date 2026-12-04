require('../challenge')(function * ({
  lines,
  isSample,
  assert
}) {
  const guessInstructions = (line) => {
    for (let length = 1; length <= line.length; ++length) {
      const pattern = line.slice(0, length).split('')
      let pos
      for (pos = length; pos < line.length; ++pos) {
        if (line[pos] === '?') {
          continue
        }
        const patternPos = pos % pattern.length
        if (pattern[patternPos] === '?') {
          pattern[patternPos] = line[pos] // fill in unknown slot from later position
          continue
        }
        if (pattern[patternPos] !== line[pos]) {
          break
        }
      }
      if (pos === line.length) {
        return pattern.join('')
      }
    }
    assert.ok(false, 'it should at least consider the whole line as a pattern')
  }

  if (isSample) {
    assert.equal(guessInstructions('rgbrgbrgbr'), 'rgb')
    assert.equal(guessInstructions('?rv'), 'vr')
    assert.equal(guessInstructions('o??v???y'), 'o?yv?')
    assert.equal(guessInstructions('??bg?v??'), '?vbg')
    assert.equal(guessInstructions('??b?????'), 'b')
    assert.equal(guessInstructions('???'), '?')
  }

  yield lines.reduce((total, line) => total + guessInstructions(line).length, 0)
  const line = lines.join('')
  yield guessInstructions(line).length
})
