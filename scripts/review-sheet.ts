import { readFileSync, writeFileSync } from 'node:fs'
import { translator } from '../src/i18n/index.ts'
import { deeds, notices } from './content-files.ts'

const esc = (s = '') => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
const ml = translator('ml')
const en = translator('en')
const font = (family: string, file: string) => {
  const data = readFileSync(new URL(`../node_modules/@fontsource/${file}`, import.meta.url)).toString('base64')
  return `@font-face{font-family:'${family}';src:url(data:font/woff2;base64,${data})}`
}
const fonts = font('Noto Sans Malayalam', 'noto-sans-malayalam/files/noto-sans-malayalam-malayalam-400-normal.woff2') + font('Amiri', 'amiri/files/amiri-arabic-400-normal.woff2')
const verdict = '<div class="v">☐ ശരി / Approve &nbsp; ☐ തിരുത്തുക / Correct &nbsp; ☐ ഒഴിവാക്കുക / Reject<p>കുറിപ്പ് / Notes:</p></div>'
const note = (n?: string) => (n ? `<p class="n"><b>Please check:</b> ${esc(n)}</p>` : '')
const items = [
  ...notices.map((n) => `<h3>${esc(n.id)}</h3><p>${esc(n.text.ml)}</p><p>${esc(n.text.en)}</p>${n.source ? `<p>Source: ${esc(n.source)}</p>` : ''}${note(n.note)}`),
  ...deeds.map((d) => `<h3>${esc(d.id)} <small>${d.category}</small></h3>
<ol>${d.steps.map((s) => `<li>${esc(s.action.ml)}<br>${esc(s.action.en)}</li>`).join('')}</ol>
${d.arabic ? `<p class="ar" dir="rtl" lang="ar">${esc(d.arabic)}</p>` : ''}${d.meaning ? `<p>${esc(d.meaning.ml)}<br>${esc(d.meaning.en)}</p>` : ''}
<p>Moments: ${d.anchors.map((a) => `${esc(ml.anchor(a))} (${esc(en.anchor(a))})`).join('; ')}</p>
<p>Source: ${esc(d.source)} · Shown during haidh/nifas: <b>${d.duringPause ? 'yes / അതെ' : 'no / ഇല്ല'}</b></p>${note(d.note)}`),
]
const html = `<!doctype html><html lang="ml"><meta charset="utf-8"><title>Cheriya Amal: scholar review sheet</title>
<style>${fonts}body{font:11pt/1.5 'Noto Sans Malayalam',sans-serif;max-width:19cm;margin:1cm auto;color:#111}article{break-inside:avoid;border-top:1px solid #777;padding:.4cm 0}p,h3{margin:.1cm 0}small{font-weight:400}.ar{font:18pt/2 Amiri,serif}.v{border:1px solid #777;padding:.2cm;margin-top:.2cm}.v p{min-height:1.2cm}.n{background:#eee;padding:.1cm .2cm}</style>
<h1>ചെറിയ അമൽ · Review sheet</h1>
<p>പണ്ഡിതന്റെ പേര് / Reviewer: ______________________ &nbsp; തീയതി / Date: ____________</p>
<p>These texts were drafted for a habit app for Shafi'i Muslims in Kerala. None has been approved. Please check the ruling, the Arabic, the source and the wording. The first step in each list is what a beginner is offered.</p>
${items.map((i) => `<article>${i}${verdict}</article>`).join('\n')}</html>`
writeFileSync('review-sheet.html', html)
console.log(`review-sheet.html written: ${items.length} items`)
