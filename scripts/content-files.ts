import { readFileSync } from 'node:fs'
import type { Deed, Notice } from '../src/content/schema.ts'
const read = (f: string) => JSON.parse(readFileSync(new URL(`../src/content/${f}`, import.meta.url), 'utf8'))
export const deeds = read('deeds.json') as Deed[]
export const notices = read('notices.json') as Notice[]
