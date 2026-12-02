import { beforeEach, describe, expect, it, vi } from 'vitest'
import apiClient from './axios'
import { HotelApi } from './hotel'

vi.mock('./axios', () => ({ default: { get: vi.fn() } }))
const client = vi.mocked(apiClient, true)

describe('HotelApi', () => {
  beforeEach(() => vi.clearAllMocks())

  it('ищет отели в справочнике и сохраняет порядок фото и метаданные', async () => {
    const meta = { total: 1, limit: 15, offset: 0, search: 'hilt' }
    client.get.mockResolvedValueOnce({ data: { data: [{
      id: 42, name: 'Hilton', stars: 5, address: 'Istanbul', description: '',
      photo_urls: ['https://example.com/1.jpg', 'https://example.com/2.jpg'],
    }], meta } })
    const result = await HotelApi.search('hilt')
    expect(client.get).toHaveBeenCalledWith('/api/v1/hotels', { params: { search: 'hilt', limit: 15 } })
    expect(result).toEqual({
      data: [{ id: 42, name: 'Hilton', stars: 5, address: 'Istanbul', description: '',
        photoUrls: ['https://example.com/1.jpg', 'https://example.com/2.jpg'] }],
      meta,
    })
  })

  it('получает категории выбранного отеля', async () => {
    client.get.mockResolvedValueOnce({ data: { data: [{ id: 7, name: 'Deluxe', description: 'Вид', photo_urls: [] }] } })
    await expect(HotelApi.getRoomCategories(42)).resolves.toEqual([
      { id: 7, name: 'Deluxe', description: 'Вид', photoUrls: [] },
    ])
    expect(client.get).toHaveBeenCalledWith('/api/v1/hotels/42/room-categories')
  })
})
