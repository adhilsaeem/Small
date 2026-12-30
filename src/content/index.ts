// In a public build vite.config.ts strips every unapproved entry out of these files.
import deedsJson from './deeds.json'
import noticesJson from './notices.json'
import type { Deed, Notice } from './schema.ts'

export const deeds = deedsJson as unknown as Deed[]
export const notices = noticesJson as unknown as Notice[]
export const deedById = (id: string) => deeds.find((d) => d.id === id)
export const notice = (id: string) => notices.find((n) => n.id === id)
