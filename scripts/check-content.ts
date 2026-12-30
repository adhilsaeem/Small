import { contentProblems, releaseProblems } from '../src/content/schema.ts'
import { deeds, notices } from './content-files.ts'
const problems = [...contentProblems(deeds, notices), ...releaseProblems(deeds, notices)]
if (problems.length) {
  console.error('Not ready for public release:\n' + problems.map((p) => `  - ${p}`).join('\n'))
  process.exit(1)
}
console.log('Content is approved and complete.')
