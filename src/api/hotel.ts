import apiClient from './axios'
import type { DirectoryHotel, HotelSearchResult, RoomCategory } from './types/hotel'

type HotelDto = Omit<DirectoryHotel, 'photoUrls'> & { photo_urls: string[] }
type RoomCategoryDto = Omit<RoomCategory, 'photoUrls'> & { photo_urls: string[] }

export class HotelApi {
  static async search(query: string, limit = 15): Promise<HotelSearchResult> {
    const response = await apiClient.get<{ data: HotelDto[]; meta: HotelSearchResult['meta'] }>(
      '/api/v1/hotels',
      { params: { search: query, limit } },
    )
    return {
      data: response.data.data.map(({ photo_urls, ...hotel }) => ({ ...hotel, photoUrls: photo_urls })),
      meta: response.data.meta,
    }
  }

  static async getRoomCategories(hotelId: number): Promise<RoomCategory[]> {
    const response = await apiClient.get<{ data: RoomCategoryDto[] }>(
      `/api/v1/hotels/${hotelId}/room-categories`,
    )
    return response.data.data.map(({ photo_urls, ...category }) => ({
      ...category,
      photoUrls: photo_urls,
    }))
  }
}
