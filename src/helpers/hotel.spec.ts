import { describe, expect, it } from 'vitest'
import {
  blankHotel, computeNights, STAR_OPTIONS, hotelAmountRule, hotelCheckOutRule,
  hotelDateRule, hotelFeeCurrencyRule, hotelFeeRule, prepareHotel, selectHotel,
  selectRoomCategory, startNewHotel, startNewRoomCategory,
} from './hotel'

describe('поля отеля оффера', () => {
  it('подставляет данные справочника и сбрасывает номер при смене отеля', () => {
    const draft = blankHotel()
    const hotel = {
      id: 42, name: 'Hilton', stars: 0, address: 'Istanbul', description: 'Отель',
      photoUrls: ['https://example.com/hotel.jpg'],
    }
    selectHotel(draft, hotel)
    expect(draft).toMatchObject({
      hotelId: 42, name: 'Hilton', stars: 0, address: 'Istanbul', description: 'Отель',
      gallery: [{ url: 'https://example.com/hotel.jpg' }],
    })
    selectRoomCategory(draft, {
      id: 9, name: 'Deluxe', description: 'Вид', photoUrls: ['https://example.com/room.jpg'],
    })
    expect(draft).toMatchObject({
      roomCategoryId: 9, roomName: 'Deluxe', roomDescription: 'Вид',
      roomGallery: [{ url: 'https://example.com/room.jpg' }],
    })
    draft.price = '12.00'
    selectHotel(draft, { ...hotel, id: 55, name: 'Rixos' })
    expect(draft).toMatchObject({
      hotelId: 55, name: 'Rixos', price: '12.00', roomCategoryId: null,
      newRoomCategory: null, roomName: '', roomDescription: '', roomGallery: [],
    })
  })

  it('собирает новые записи из текущих полей и отбрасывает пустые ссылки', () => {
    const draft = blankHotel()
    expect(STAR_OPTIONS.map(({ value }) => value)).toEqual([0, 1, 2, 3, 4, 5])
    startNewHotel(draft, '  Rixos  ')
    expect(draft.stars).toBe(3)
    draft.stars = 5
    draft.gallery = [{ url: ' https://example.com/hotel.jpg ' }, { url: ' ' }]
    startNewRoomCategory(draft)
    draft.roomName = ' Suite '
    draft.roomDescription = 'Описание'
    draft.roomGallery = [{ url: '' }]
    expect(prepareHotel(draft)).toMatchObject({
      hotelId: null, roomCategoryId: null,
      newHotel: { name: 'Rixos', stars: 5, address: '', description: '', photoUrls: ['https://example.com/hotel.jpg'] },
      newRoomCategory: { name: 'Suite', description: 'Описание', photoUrls: [] },
    })
  })

  it('проверяет даты, десятичные суммы и обе части сбора', () => {
    expect(hotelAmountRule('0')).toBe(true)
    expect(hotelAmountRule('1,2')).not.toBe(true)
    expect(hotelAmountRule('1.234')).not.toBe(true)
    expect(hotelDateRule('2026-02-30')).not.toBe(true)
    expect(hotelCheckOutRule('2026-05-14', '2026-05-14')).not.toBe(true)
    expect(hotelCheckOutRule('2026-05-14', '2026-05-17')).toBe(true)
    expect(computeNights('2026-05-14', '2026-05-17')).toBe(3)
    expect(hotelFeeRule('', 'USD')).not.toBe(true)
    expect(hotelFeeCurrencyRule('15', null)).not.toBe(true)
    expect(hotelFeeRule('15', 'USD')).toBe(true)
    expect(hotelFeeRule('', null)).toBe(true)
  })
})
