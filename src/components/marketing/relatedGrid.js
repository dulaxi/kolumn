// Column classes for a "related items" grid (more posts, more stories, more
// templates), sized by how many items there are, so a short list never
// leaves an empty column beside it — claude.com's cards always fill their
// row. Literal strings, because Tailwind's JIT only sees literals.
export function relatedGridCols(count) {
  if (count <= 1) return 'grid-cols-1 max-w-xl'
  if (count === 2) return 'grid-cols-1 sm:grid-cols-2'
  return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
}
