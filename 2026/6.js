require('../challenge')(function * ({
  lines,
  assert,
  verbose,
  isSample
}) {
/* Hint
Those connection lines aren't just an abstract graph — they describe a square tile layout. Every light sits at some (row, col) position in an N×N grid, and "connected" means "orthogonally adjacent" (directly above/below/left/right). That's why the example redraws into:

4--9--2
|  |  |
1--6--5
|  |  |
3--8--7

So "the light exactly in the middle of the grid" literally means the light that lands in the center cell of that reconstructed square — row N/2, col N/2. In a 3×3 that's the one cell with a neighbor on all four sides; in the example that's 6.

The tip for your approach: don't try to compute anything from the ID numbers themselves. Instead, reconstruct the 2D positions from the adjacency info, then read off whatever ends up in the center.

A couple of hints that make the reconstruction tractable (still no answer):

- The number of connections a light has (its degree) tells you where it lives: corners have 2 neighbors, edges have 3, interior cells have 4. That's often how people find an anchor to start laying out the grid.
- Since it's a square grid, once you place one light and walk its neighbor-of-neighbor relationships, the rest of the coordinates fall into place.

the puzzle states it's a square grid, so the total number of lights is always a perfect square, and the side length is its square root. 9 lights → 3×3, 25 → 5×5, 49 → 7×7, and so on.

Two things worth keeping in mind for the real input:

- Your actual input will be much bigger, but the same rule holds: count the distinct light IDs, take √count, and that's N.
- Because you want the single middle light, N will be odd (an even-sided square has no single center cell, it'd have 4). That's a nice sanity check — if √count comes out even or non-integer, something's off in your parsing.
*/

  class Node {
    static list = new Map()

    static getOrBuild (id) {
      if (Node.list.has(id)) {
        return Node.list.get(id)
      }
      const node = new Node(id)
      Node.list.set(id, node)
      return node
    }

    #id
    get id () {
      return this.#id
    }

    #connections
    get connections () {
      return this.#connections
    }

    constructor (id) {
      this.#id = id
      this.#connections = []
    }

    has (node) {
      // getOrBuild guarantees one instance per id, so identity is enough.
      return this.#connections.includes(node)
    }

    connect (node) {
      assert.ok(!this.has(node))
      this.#connections.push(node)
      assert.ok(!node.has(this))
      node.#connections.push(this)
    }

    toString () {
      return `Node(${this.#id}: ${this.#connections.map(node => node.id).join(',')})`
    }
  }

  for (const line of lines) {
    const [, nodeId, connections] = /(\d+)-(.*)/.exec(line) ?? []
    if (!nodeId) {
      continue
    }
    const node = Node.getOrBuild(Number(nodeId))
    for (const connectedNodeId of connections.split(',')) {
      node.connect(Node.getOrBuild(Number(connectedNodeId)))
    }
  }

  const corners = [...Node.list.values()].filter(node => node.connections.length === 2)
  const edges = [...Node.list.values()].filter(node => node.connections.length === 3)
  const squareSize = Math.sqrt(Node.list.size)

  if (verbose) {
    console.log('Node count.  ', Node.list.size)
    console.log('Node list    ', [...Node.list.values()]
      .map(node => `\n\t${node.toString()}`)
      .join(''))
    console.log('Square size  ', squareSize)
    console.log('Corners nodes', corners
      .map(node => `\n\t${node.toString()}`)
      .join(''))
    console.log('Edge nodes   ', edges
      .map(node => `\n\t${node.toString()}`)
      .join(''))
  }

  const place = (seed) => {
    const grid = Array.from(
      { length: squareSize },
      () => Array(squareSize).fill(null)
    )

    // Pick one corner and fill related borders (seed enables to use all possible combinations)
    const firstCorner = corners[Math.floor(seed / 2)]
    grid[0][0] = firstCorner
    grid[1][0] = firstCorner.connections[seed % 2]
    grid[0][1] = firstCorner.connections[(seed + 1) % 2]
    const placed = new Set([firstCorner, firstCorner.connections[0], firstCorner.connections[1]])
    // A border light has degree < 4; interior lights have exactly 4 neighbors.
    const isBorder = (node) => node.connections.length !== 4
    for (let index = 2; index < squareSize; ++index) {
      const currentYNode = grid[index - 1][0]
      const nextYNode = currentYNode.connections.find(node => isBorder(node) && !placed.has(node))
      assert.ok(nextYNode)
      grid[index][0] = nextYNode
      placed.add(nextYNode)

      const currentXNode = grid[0][index - 1]
      const nextXNode = currentXNode.connections.find(node => isBorder(node) && !placed.has(node))
      assert.ok(nextXNode)
      grid[0][index] = nextXNode
      placed.add(nextXNode)
    }
    /*
      Now fill the interior (border are known)
      *****
      *X.o. <- index
      *.
      *o    <- offset
      *.
    */
    // Each interior cell is the unique still-unplaced light shared by its
    // left and up neighbours' connection lists (the other shared neighbour is
    // the already-placed diagonal cell). Intersecting the two ≤4-entry lists
    // is O(1) per cell instead of scanning every node in the graph.
    const commonNeighbour = (a, b) =>
      a.connections.find(node => b.connections.includes(node) && !placed.has(node))

    for (let index = 1; index < squareSize; ++index) {
      for (let offset = 0; offset < squareSize - index; ++offset) {
        // vertical
        const verticalNode = commonNeighbour(grid[index + offset][index - 1], grid[index + offset - 1][index])
        assert.ok(verticalNode)
        grid[index + offset][index] = verticalNode
        placed.add(verticalNode)

        if (offset === 0) {
          continue
        }

        // horizontal
        const horizontalNode = commonNeighbour(grid[index][index + offset - 1], grid[index - 1][index + offset])
        assert.ok(horizontalNode)
        grid[index][index + offset] = horizontalNode
        placed.add(horizontalNode)
      }
    }
    return grid
  }

  // place() is deterministic per seed, so memoise: part 1 and part-2 seed 0
  // share the same grid instead of rebuilding it.
  const grids = []
  const gridFor = (seed) => (grids[seed] ??= place(seed))

  const middleCoordinate = Math.floor(squareSize / 2)
  yield gridFor(0)[middleCoordinate][middleCoordinate].id

  // The three reference lights and their required coordinates, plus the light
  // we ultimately want to locate.
  const targets = [[1, 47, 30], [2, 29, 59], [3, 56, 35]]
  const wanted = new Set([1, 2, 3, 2026])

  // Walk the grid once, stopping as soon as all four lights of interest are
  // found. Returns a Map of id -> [x, y].
  const locate = (grid) => {
    const found = new Map()
    for (let y = 0; y < squareSize; ++y) {
      for (let x = 0; x < squareSize; ++x) {
        const { id } = grid[y][x]
        if (wanted.has(id)) {
          found.set(id, [x, y])
          if (found.size === wanted.size) {
            return found
          }
        }
      }
    }
    return found
  }

  let solved = false
  for (let seed = 0; seed < 8 && !solved; ++seed) {
    const found = locate(gridFor(seed))
    // On the real input all four lights exist; the sample has no light 2026.
    assert.ok(isSample || found.size === wanted.size)
    if (!found.has(1)) {
      continue
    }

    // Translate so light 1 lands on its target, then require lights 2 and 3 to
    // line up too. Among the 8 orientations exactly one satisfies all three.
    const [x1, y1] = found.get(1)
    const xOffset = 47 - x1
    const yOffset = 30 - y1

    if (verbose) {
      console.log('Seed', seed, ...[...found].map(([id, [x, y]]) => `${id}:${x},${y}`))
    }

    if (targets.every(([id, tx, ty]) => {
      const [x, y] = found.get(id)
      return x + xOffset === tx && y + yOffset === ty
    })) {
      const [x2026, y2026] = found.get(2026)
      yield `${x2026 + xOffset},${y2026 + yOffset}`
      solved = true
    }
  }
  // The sample uses different reference coordinates than the ones hard-coded
  // above, so a match is only expected on the real input.
  assert.ok(solved || isSample)
})
