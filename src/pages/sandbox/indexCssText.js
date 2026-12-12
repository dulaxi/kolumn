// index.css as text, in its own module so a test can stand in for it:
// Vitest's CSS handling turns a `?raw` import of a stylesheet into ''.
import css from '../../index.css?raw'

export default css
