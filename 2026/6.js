require('../challenge')(function * ({
  lines,
  assert,
  verbose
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
      for (const connection of this.#connections) {
        if (node.id === connection.id) {
          return true
        }
      }
      return false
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
    for (let index = 2; index < squareSize; ++index) {
      const currentYNode = grid[index - 1][0]
      const nextYNode = currentYNode.connections.find(node => (edges.includes(node) || corners.includes(node)) && !placed.has(node))
      assert.ok(nextYNode)
      grid[index][0] = nextYNode
      placed.add(nextYNode)

      const currentXNode = grid[0][index - 1]
      const nextXNode = currentXNode.connections.find(node => (edges.includes(node) || corners.includes(node)) && !placed.has(node))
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
    for (let index = 1; index < squareSize; ++index) {
      for (let offset = 0; offset < squareSize - index; ++offset) {
        // vertical
        const neighborsOfVertical = [grid[index + offset][index - 1], grid[index + offset - 1][index]]
        const verticalNodes = [...Node.list.values()].filter(node =>
          node.connections.filter(connection => neighborsOfVertical.includes(connection)).length === 2 &&
          !placed.has(node)
        )
        assert.strictEqual(verticalNodes.length, 1)
        grid[index + offset][index] = verticalNodes[0]
        placed.add(verticalNodes[0])

        if (offset === 0) {
          continue
        }

        // horizontal
        const neighborsOfHorizontal = [grid[index][index + offset - 1], grid[index - 1][index + offset]]
        const horizontalNodes = [...Node.list.values()].filter(node =>
          node.connections.filter(connection => neighborsOfHorizontal.includes(connection)).length === 2 &&
          !placed.has(node)
        )
        assert.strictEqual(horizontalNodes.length, 1)
        grid[index][index + offset] = horizontalNodes[0]
        placed.add(horizontalNodes[0])
      }
    }
    return grid
  }

  const solution1Grid = place(0)
  const middleCoordinate = Math.floor(squareSize / 2)
  yield solution1Grid[middleCoordinate][middleCoordinate].id

  for (let seed = 0; seed < 8; ++seed) {
    const solution2Grid = place(seed)
    let x1, y1, x2, y2, x3, y3, x2026, y2026
    for (let y = 0; y < squareSize; ++y) {
      for (let x = 0; x < squareSize; ++x) {
        const node = solution2Grid[y][x]
        if (node.id === 1) {
          x1 = x
          y1 = y
        } else if (node.id === 2) {
          x2 = x
          y2 = y
        } else if (node.id === 3) {
          x3 = x
          y3 = y
        } else if (node.id === 2026) {
          x2026 = x
          y2026 = y
        }
      }
    }
    if (verbose) {
      console.log('Seed', seed)
      console.log(1, x1, y1)
      console.log(2, x2, y2)
      console.log(3, x3, y3)
      console.log(2026, x2026, y2026)
    }
    /*
      The light with ID 1 goes at coordinates 47,30
      The light with ID 2 goes at coordinates 29,59
      The light with ID 3 goes at coordinates 56,35
    */
    const xOffset = 47 - x1
    const yOffset = 30 - y1
    if ((x2 + xOffset === 29) && (y2 + yOffset === 59) &&
      (x3 + xOffset === 56) && (y3 + yOffset === 35)
    ) {
      yield `${x2026 + xOffset},${y2026 + yOffset}`
      break
    }
  }
})
