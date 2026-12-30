import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan'
import { PRAYERS, type Prayer } from '../content/schema.ts'

/** District headquarters. one point per district; use the minute adjustment for far taluks. */
export const DISTRICTS: Record<string, { ml: string; en: string; lat: number; lng: number }> = {
  kasaragod: { ml: 'കാസർകോട്', en: 'Kasaragod', lat: 12.4996, lng: 74.9869 },
  kannur: { ml: 'കണ്ണൂർ', en: 'Kannur', lat: 11.8745, lng: 75.3704 },
  wayanad: { ml: 'വയനാട്', en: 'Wayanad', lat: 11.6103, lng: 76.0828 },
  kozhikode: { ml: 'കോഴിക്കോട്', en: 'Kozhikode', lat: 11.2588, lng: 75.7804 },
  malappuram: { ml: 'മലപ്പുറം', en: 'Malappuram', lat: 11.051, lng: 76.0711 },
  palakkad: { ml: 'പാലക്കാട്', en: 'Palakkad', lat: 10.7867, lng: 76.6548 },
  thrissur: { ml: 'തൃശ്ശൂർ', en: 'Thrissur', lat: 10.5276, lng: 76.2144 },
  ernakulam: { ml: 'എറണാകുളം', en: 'Ernakulam', lat: 9.9816, lng: 76.2999 },
  idukki: { ml: 'ഇടുക്കി', en: 'Idukki', lat: 9.8497, lng: 76.9681 },
  kottayam: { ml: 'കോട്ടയം', en: 'Kottayam', lat: 9.5916, lng: 76.5222 },
  alappuzha: { ml: 'ആലപ്പുഴ', en: 'Alappuzha', lat: 9.4981, lng: 76.3388 },
  pathanamthitta: { ml: 'പത്തനംതിട്ട', en: 'Pathanamthitta', lat: 9.2648, lng: 76.787 },
  kollam: { ml: 'കൊല്ലം', en: 'Kollam', lat: 8.8932, lng: 76.6141 },
  thiruvananthapuram: { ml: 'തിരുവനന്തപുരം', en: 'Thiruvananthapuram', lat: 8.5241, lng: 76.9366 },
}

export const NO_ADJUST: Record<Prayer, number> = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }

/**
 * Shafi'i Asr, 20° Fajr, 18° Isha, plus the 2-3 minute safety margin used in Kerala.
 * Fitted to the Kerala calendar prepared by Dr. Mustafa Darimi Karippur (digitised at
 * its-me-nishmal.github.io/KERALA-AZAN-DATA): within 2 minutes on every day in all 14 districts.
 */
export function prayerTimes(date: Date, district: string, adjust = NO_ADJUST): Record<Prayer, Date> {
  const d = DISTRICTS[district] ?? DISTRICTS.kozhikode!
  const params = CalculationMethod.Karachi()
  params.fajrAngle = 20
  Object.assign(params.methodAdjustments, { dhuhr: 2, asr: 2, maghrib: 3, isha: 2 })
  params.madhab = Madhab.Shafi
  Object.assign(params.adjustments, adjust)
  const t = new PrayerTimes(new Coordinates(d.lat, d.lng), date, params)
  return Object.fromEntries(PRAYERS.map((p) => [p, t[p]])) as Record<Prayer, Date>
}

export const clock = (d: Date) =>
  new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }).format(d)
