require('../challenge')(function * ({
  lines,
  assert,
  verbose
}) {
  const buildAppend = (number) => {
    const append = (value) => value === 0 ? number : value * 10 + number
    append.metadata = { number }
    return append
  }
  assert.equal(buildAppend(1)(0), 1)
  assert.equal(buildAppend(1)(10), 101)

  const buildMul = (number) => {
    const mul = (value) => value * number
    mul.metadata = { number, nonZeroOnly: true }
    return mul
  }
  assert.equal(buildMul(2)(0), 0)
  assert.equal(buildMul(2)(10), 20)
  assert.equal(buildMul(9)(99), 891)

  const buildDiv = (number) => {
    const div = (value) => Math.floor(value / number)
    div.metadata = { number, nonZeroOnly: true }
    return div
  }
  assert.equal(buildDiv(7)(118), 16)
  assert.equal(buildDiv(7)(16), 2)

  const buildReplace = (from, to) => {
    const replace = (value) => Number(value.toString().replaceAll(from, to))
    replace.metadata = { from, to, nonZeroOnly: from !== 0 }
    return replace
  }
  assert.equal(buildReplace(1, 8)(101), 808)
  assert.equal(buildReplace(1, 8).metadata.nonZeroOnly, true)
  assert.equal(buildReplace(0, 8)(0), 8)
  assert.equal(buildReplace(0, 8).metadata.nonZeroOnly, false)

  const buildOct = () => {
    const oct = (value) => Number(Number(value).toString(8))
    oct.metadata = { nonZeroOnly: true }
    return oct
  }
  assert.equal(buildOct()(123), 173)
  assert.equal(buildOct()(173), 255)

  const buildBksp = () => {
    const bksp = (value) => Math.floor(value / 10)
    bksp.metadata = { nonZeroOnly: true }
    return bksp
  }
  assert.equal(buildBksp()(1), 0)
  assert.equal(buildBksp()(26), 2)
  assert.equal(buildBksp()(2), 0)
  assert.equal(buildBksp()(0), 0)

  const buttons = lines[0].split(' ').map(button => {
    if (button === '[oct]') {
      return buildOct()
    }
    if (button === '[bksp]') {
      return buildBksp()
    }
    if (button.startsWith('[*')) {
      return buildMul(Number(button.slice(2, -1)))
    }
    if (button.startsWith('[/')) {
      return buildDiv(Number(button.slice(2, -1)))
    }
    const [, from, to] = /\[(\d+)->(\d+)\]/.exec(button) ?? []
    if (from && to) {
      return buildReplace(Number(from), Number(to))
    }
    const [, number] = /\[(\d+)\]/.exec(button) ?? []
    if (!number) {
      throw new Error(`Unknown button ${button}`)
    }
    return buildAppend(Number(number))
  })

  if (verbose) {
    console.log('Buttons', buttons)
  }

  const press3buttons = () => {
    const values = new Set([0])
    for (const button1 of buttons) {
      if (button1.metadata.nonZeroOnly) {
        continue
      }
      const value1 = button1(0)
      values.add(value1)
      for (const button2 of buttons) {
        const value2 = button2(value1)
        values.add(value2)
        for (const button3 of buttons) {
          if (value2 === 0 && button3.metadata.nonZeroOnly) {
            continue
          }
          const value3 = button3(value2)
          values.add(value3)
        }
      }
    }
    return values
  }

  const sum = (values) => {
    let result = 0
    for (const value of values) {
      result += value
    }
    return result
  }

  const todo = press3buttons()

  yield sum(todo)

  const done = new Set([0])
  while (todo.size) {
    const value = todo.values().next().value
    todo.delete(value)
    done.add(value)
    for (const button of buttons) {
      const nextValue = button(value)
      if (nextValue >= 10_000 || done.has(nextValue)) {
        continue
      }
      todo.add(nextValue)
    }
  }

  yield sum(done)
})
