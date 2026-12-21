// Minimal ambient types for bun:test so root-level test files typecheck.
declare module "bun:test" {
  export interface MockObject {
    (...args: unknown[]): unknown
    mock: {
      calls: unknown[]
      clear(): void
      reset(): void
    }
    mockResolvedValue(value: unknown): MockObject
    mockRejectedValue(value: unknown): MockObject
    mockImplementation(fn: (...args: unknown[]) => unknown): MockObject
  }

  export interface MockCallable {
    (implementation?: unknown): MockObject
    module: (path: string, factory: () => unknown) => void
  }

  export const mock: MockCallable

  export function describe(name: string, fn: () => void): void
  export function it(name: string, fn: () => void | Promise<void>): void
  export function beforeEach(fn: () => void | Promise<void>): void
  export function afterEach(fn: () => void | Promise<void>): void
  export function expect(actual: unknown): {
    toBe(expected: unknown): void
    toEqual(expected: unknown): void
    toBeNull(): void
    toBeUndefined(): void
    toBeDefined(): void
    toBeTruthy(): void
    toHaveLength(n: number): void
    toHaveBeenCalledTimes(n: number): void
    toHaveBeenCalled(): void
    toContain(expected: string): void
    toThrow(expected?: string): void
    resolves: { toBe(expected: unknown): Promise<void> }
    not: {
      toHaveBeenCalled(): void
      toBe(expected: unknown): void
      toBeNull(): void
      toBeUndefined(): void
      toBeDefined(): void
      toContain(expected: string): void
      toHaveLength(n: number): void
    }
  }
}
