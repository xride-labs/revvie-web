// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'

/**
 * A server page that imports a plain value (an array, a helper) from a 'use client' module
 * gets a client reference instead, and calling it throws at request time. That took down
 * `/clubs/[id]` and `/clubs/[id]/manage`, and no unit test noticed because jsdom ignores
 * the directive. Components (PascalCase) and types are fine to import.
 */
const ROOT = path.resolve(__dirname, '../..')
const ENTRY = /^(page|layout|route|loading|not-found|sitemap|robots|manifest)\.tsx?$/

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name)
    return e.isDirectory() ? walk(full) : [full]
  })
}

function isClientModule(file: string): boolean {
  const source = readFileSync(file, 'utf8').replace(/^(\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)+/, '')
  return /^['"]use client['"]/.test(source)
}

function resolveImport(from: string, spec: string): string | null {
  const base = spec.startsWith('@/')
    ? path.join(ROOT, spec.slice(2))
    : spec.startsWith('.')
      ? path.resolve(path.dirname(from), spec)
      : null
  if (!base) return null
  return (
    ['.tsx', '.ts', '/index.ts', '/index.tsx'].map((x) => base + x).find(existsSync) ?? null
  )
}

describe('server and client boundary', () => {
  it('no server entry file imports a plain value from a client module', () => {
    const offenders: string[] = []
    for (const file of walk(path.join(ROOT, 'app'))) {
      if (!ENTRY.test(path.basename(file)) || isClientModule(file)) continue
      const source = readFileSync(file, 'utf8')
      for (const m of source.matchAll(
        /import\s+(type\s+)?\{([^}]*)\}\s+from\s+['"]([^'"]+)['"]/g,
      )) {
        const [, typeOnly, names, spec] = m
        if (typeOnly) continue
        const target = resolveImport(file, spec)
        if (!target || !isClientModule(target)) continue
        for (const raw of names.split(',')) {
          const name = raw.trim()
          if (!name || name.startsWith('type ') || /^[A-Z][a-z]/.test(name)) continue
          offenders.push(`${path.relative(ROOT, file)} imports ${name} from ${spec}`)
        }
      }
    }
    expect(offenders).toEqual([])
  })
})
