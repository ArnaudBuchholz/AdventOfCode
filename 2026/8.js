require('../challenge')(async function * ({
  lines,
  verbose
}) {
  const seed = lines[0].slice('Seed: '.length)
  const passwordStart = Number(lines[1].slice('Password start: '.length))
  const passwordLength = Number(lines[2].slice('Password length: '.length))

  if (verbose) {
    console.log(`Seed: ${seed}
Password start: ${passwordStart}
Password length: ${passwordLength}`)
  }

  const seedLength = seed.length // length of the seed, e.g. "abcde" -> 5

  // For part 2 the answer lives around position 100,000,000,000,000. We can
  // NEVER build a string that long. But we don't have to: every letter past
  // the seed is just a *copy* of an earlier letter. So instead of growing the
  // string forwards, we take the position we want and walk it *backwards*,
  // step by step, until it lands inside the original seed. Then we just read
  // that seed letter.
  //
  // The puzzle grows the string in steps. On step N it looks at N letters
  // (starting at the Nth letter) and pastes them, reversed, onto the end.
  // So every letter the steps add is a duplicate of one that already existed.
  // That's the hook: given a copied letter, we can always ask "where did you
  // come from?" and jump to the original, which is closer to the seed.
  //
  // Two facts :
  // 1. Length after step N:   len(N) = seedLength + (1 + 2 + ... + N)
  //                                  = seedLength + N*(N+1)/2
  //    (step 1 adds 1 letter, step 2 adds 2, ... step N adds N.)
  //
  // 2. Where a pasted letter came from. Step N pastes N letters onto the end,
  //    occupying positions len(N-1)+1 .. len(N). Because they were pasted
  //    REVERSED, the letter sitting at position `q` is a copy of the letter at:
  //
  //        source(q) = len(N-1) + 2*N - q
  //
  //    This source is always an EARLIER position, so we make progress.
  //
  // WORKED EXAMPLE: seed "abcde" (seedLength = 5), find position 60.
  //   len(9)  = 5 + 45 = 50
  //   len(10) = 5 + 55 = 60   -> 60 is in the chunk step 10 pasted (positions 51..60)
  //   source  = len(9) + 2*10 - 60 = 50 + 20 - 60 = 10  -> jump to position 10
  //   len(2)  = 5 + 3 = 8
  //   len(3)  = 5 + 6 = 11     -> 10 is in the chunk step 3 pasted (positions 9..11)
  //   source  = len(2) + 2*3 - 10 = 8 + 6 - 10 = 4       -> jump to position 4
  //   4 <= 5, so it's a seed letter: seed[4-1] = seed[3] = "d".  (Correct!)
  const letterAt = (position) => {
    // Positions are 1-indexed to match the puzzle's wording.
    while (position > seedLength) {
      // Which step N pasted the chunk that contains `position`?
      // We need the smallest N with len(N) >= position,
      // i.e. the smallest N with N*(N+1)/2 >= position - seedLength.
      const reach = position - seedLength
      // Start from the exact solution of N*(N+1)/2 = reach, then nudge by ±1
      // to correct any floating-point rounding (cheap and bulletproof).
      let n = Math.max(1, Math.floor((Math.sqrt(8 * reach + 1) - 1) / 2))
      while (n * (n + 1) / 2 < reach) ++n
      while (n > 1 && (n - 1) * n / 2 >= reach) --n

      const lenPrev = seedLength + (n - 1) * n / 2 // = len(n-1), length before step n
      position = lenPrev + 2 * n - position // jump to where this letter was copied from
    }
    // `position` is now inside the seed. Convert 1-indexed -> 0-indexed.
    return seed[position - 1]
  }

  // Read `passwordLength` consecutive letters starting at `start`,
  // looking each one up directly instead of slicing a giant string.
  const readPassword = (start) => {
    let password = ''
    for (let i = 0; i < passwordLength; ++i) {
      password += letterAt(start + i)
    }
    return password
  }

  // Part 1: read the password at the given start.
  yield readPassword(passwordStart)
  // Part 2: same thing, but the start is pushed 100,000,000,000,000 further.
  yield readPassword(passwordStart + 100000000000000)
})
