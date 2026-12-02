export interface NewHotel {
  name: string
  stars: number
  address: string
  description: string
  photoUrls: string[]
}

export interface DirectoryHotel extends NewHotel {
  id: number
}

export interface NewRoomCategory {
  name: string
  description: string
  photoUrls: string[]
}

export interface RoomCategory extends NewRoomCategory {
  id: number
}

export interface HotelSearchResult {
  data: DirectoryHotel[]
  meta: { total: number; limit: number; offset: number; search: string }
}
