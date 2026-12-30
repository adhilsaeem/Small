import type { Day } from './dates.ts'
const esc = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n')
/** A daily calendar reminder in the phone's own local time. */
export function dailyReminder(title: string, from: Day, time: string, stamp: Date): string {
  const at = `${from.replaceAll('-', '')}T${time.replace(':', '')}00`
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cheriya Amal//EN', 'BEGIN:VEVENT',
    'UID:daily-reminder@cheriya-amal', `DTSTAMP:${stamp.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${at}`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY', `SUMMARY:${esc(title)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${esc(title)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n')
}
