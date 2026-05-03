/**
 * Vitest global setup file.
 *
 * Imported before every test file via `setupFiles` in vite.config.ts.
 * Extends `expect` with @testing-library/jest-dom matchers so tests can use
 * assertions like `toBeInTheDocument()`, `toHaveTextContent()`, etc.
 */
import "@testing-library/jest-dom";
