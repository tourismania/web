import type { DirectoryHotel, RoomCategory } from '@/api/types/hotel'
import type { Hotel, Image } from '@/api/types/offer'

export const STAR_OPTIONS = [
  { title: 'Без звёзд', value: 0 },
  ...[1, 2, 3, 4, 5].map((stars) => ({ title: String(stars), value: stars })),
]

export function blankHotel(): Hotel {
  return {
    hotelId: null,
    newHotel: null,
    roomCategoryId: null,
    newRoomCategory: null,
    name: '',
    stars: 3,
    address: '',
    description: '',
    gallery: [],
    roomName: '',
    roomDescription: '',
    roomGallery: [],
    checkIn: '',
    checkOut: '',
    price: '',
    currency: 'RUB',
    serviceFee: '',
    serviceFeeCurrency: null,
    managerComment: '',
  }
}

export function selectHotel(draft: Hotel, hotel: DirectoryHotel | null): void {
  draft.hotelId = hotel?.id ?? null
  draft.newHotel = null
  draft.name = hotel?.name ?? ''
  draft.stars = hotel?.stars ?? 3
  draft.address = hotel?.address ?? ''
  draft.description = hotel?.description ?? ''
  draft.gallery = (hotel?.photoUrls ?? []).map((url) => ({ url }))
  selectRoomCategory(draft, null)
}

export function selectRoomCategory(draft: Hotel, category: RoomCategory | null): void {
  draft.roomCategoryId = category?.id ?? null
  draft.newRoomCategory = null
  draft.roomName = category?.name ?? ''
  draft.roomDescription = category?.description ?? ''
  draft.roomGallery = (category?.photoUrls ?? []).map((url) => ({ url }))
}

export function startNewHotel(draft: Hotel, name: string): void {
  selectHotel(draft, null)
  draft.name = name.trim()
  draft.newHotel = { name: draft.name, stars: draft.stars, address: '', description: '', photoUrls: [] }
}

export function startNewRoomCategory(draft: Hotel): void {
  selectRoomCategory(draft, null)
  draft.newRoomCategory = { name: '', description: '', photoUrls: [] }
}

function cleanGallery(gallery: Image[]): Image[] {
  return gallery.map(({ url }) => ({ url: url.trim() })).filter(({ url }) => url !== '')
}

/** Собирает данные справочника из полей диалога в момент сохранения позиции. */
export function prepareHotel(draft: Hotel): Hotel {
  const gallery = cleanGallery(draft.gallery)
  const roomGallery = cleanGallery(draft.roomGallery)
  const name = draft.name.trim()
  const roomName = draft.roomName.trim()
  return {
    ...draft,
    name,
    gallery,
    roomGallery,
    price: draft.price.trim(),
    serviceFee: draft.serviceFee.trim(),
    newHotel: draft.newHotel
      ? { name, stars: draft.stars, address: draft.address, description: draft.description, photoUrls: gallery.map(({ url }) => url) }
      : null,
    newRoomCategory: draft.newRoomCategory
      ? { name: roomName, description: draft.roomDescription, photoUrls: roomGallery.map(({ url }) => url) }
      : null,
  }
}

export function hotelAmountRule(value: unknown): true | string {
  return (typeof value === 'string' && /^\d{1,10}(\.\d{1,2})?$/.test(value.trim()))
    || 'Укажите сумму в десятичной записи с точкой'
}

export function hotelDateRule(value: string): true | string {
  if (!value) return 'Укажите дату'
  const date = new Date(value + 'T00:00:00Z')
  return (!Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value)
    || 'Укажите корректную дату'
}

export function hotelCheckOutRule(checkIn: string, checkOut: string): true | string {
  const valid = hotelDateRule(checkOut)
  if (valid !== true) return valid
  return (!checkIn || checkOut > checkIn) || 'Выезд должен быть позже заезда'
}

export function hotelFeeRule(amount: string, currency: string | null): true | string {
  if (amount.trim()) return hotelAmountRule(amount)
  return !currency || 'Укажите сумму сбора'
}

export function hotelFeeCurrencyRule(amount: string, currency: string | null): true | string {
  return (!amount.trim() || !!currency) || 'Укажите валюту сбора'
}

/**
 * Считает количество ночей между датами заезда и выезда.
 *
 * Используем разницу календарных дат: при стандартной конвенции
 * "заезд в 14:00 / выезд в 12:00" количество ночей равно разнице дат,
 * потому что время заезда/выезда не пересекает границу очередных суток.
 *
 * Принимает строки в формате `YYYY-MM-DD`. Если строка содержит временную
 * часть — она игнорируется (берётся только дата).
 *
 * Возвращает 0, если даты не заданы, не парсятся или `checkOut <= checkIn`.
 */
export function computeNights(
  checkIn: string | null | undefined,
  checkOut: string | null | undefined,
): number {
  const a = parseDateOnly(checkIn)
  const b = parseDateOnly(checkOut)
  if (!a || !b) return 0
  const diffMs = b.getTime() - a.getTime()
  if (diffMs <= 0) return 0
  // Используем UTC при парсинге, поэтому получим целое число суток без
  // влияния переходов на летнее/зимнее время.
  return Math.round(diffMs / 86_400_000)
}

function parseDateOnly(value: string | null | undefined): Date | null {
  if (!value) return null
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value))
  if (!m) return null
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))
}

/**
 * Русское склонение слова "ночь" по числу.
 *   1, 21, 31, ...      → "ночь"
 *   2-4, 22-24, ...     → "ночи"
 *   0, 5-20, 25-30, ... → "ночей"
 */
export function pluralizeNights(n: number): string {
  const abs = Math.abs(n)
  const mod10 = abs % 10
  const mod100 = abs % 100
  if (mod10 === 1 && mod100 !== 11) return `${n} ночь`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} ночи`
  return `${n} ночей`
}
