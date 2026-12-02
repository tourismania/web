import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import { HotelApi } from '@/api/hotel'
import type { Hotel } from '@/api/types/offer'
import HotelSelect from '@/components/common/HotelSelect.vue'
import { blankHotel } from '@/helpers/hotel'
import HotelEditDialog from './HotelEditDialog.vue'

vi.mock('@/api/hotel', () => ({ HotelApi: { search: vi.fn(), getRoomCategories: vi.fn() } }))

const directoryHotel = {
  id: 42, name: 'Hilton Istanbul Bomonti', stars: 5, address: 'Istanbul', description: 'Отель',
  photoUrls: ['https://example.com/hotel.jpg'],
}
const category = { id: 7, name: 'Deluxe', description: 'Вид', photoUrls: ['https://example.com/room.jpg'] }

function validStay(): Hotel {
  return { ...blankHotel(), checkIn: '2026-05-14', checkOut: '2026-05-17', price: '45000' }
}

describe('HotelEditDialog', () => {
  let wrapper: VueWrapper | undefined

  beforeAll(() => {
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
    vi.stubGlobal('visualViewport', new EventTarget())
    Element.prototype.scrollIntoView = vi.fn()
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    vi.clearAllMocks()
    document.body.innerHTML = ''
  })

  async function open(hotel: Hotel) {
    vi.mocked(HotelApi.getRoomCategories).mockResolvedValue([category])
    const w = mount(HotelEditDialog, {
      props: { modelValue: true, hotel },
      attachTo: document.body,
      global: { plugins: [createVuetify({ components, directives })] },
    })
    wrapper = w
    await flushPromises()
    return w
  }

  async function save() {
    const button = Array.from(document.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === 'Сохранить')
    if (!button) throw new Error('Кнопка сохранения не найдена')
    button.click()
    await flushPromises()
  }

  it('отмечает обязательные поля и оставляет диалог открытым', async () => {
    const w = await open(blankHotel())
    await save()
    expect(w.emitted('save')).toBeUndefined()
    expect(w.emitted('update:modelValue')).toBeUndefined()
    expect(document.body.textContent).toContain('Выберите отель')
    expect(document.body.textContent).toContain('Укажите дату')
  })

  it('подставляет выбранный отель и категорию и сохраняет правки в позиции', async () => {
    const w = await open(validStay())
    w.findComponent(HotelSelect).vm.$emit('select', directoryHotel)
    await flushPromises()
    expect(HotelApi.getRoomCategories).toHaveBeenCalledWith(42)
    const selects = w.findAllComponents(components.VSelect)
    selects.find((select) => select.props('label') === 'Категория номера')?.vm.$emit('update:modelValue', category.id)
    const description = w.findAllComponents(components.VTextarea).find((field) => field.props('label') === 'Описание отеля')
    description?.vm.$emit('update:modelValue', 'Моё описание')
    await flushPromises()
    await save()
    expect(w.emitted('save')?.[0]?.[0]).toMatchObject({
      hotelId: 42, roomCategoryId: 7, name: directoryHotel.name, stars: 5,
      address: 'Istanbul', description: 'Моё описание', roomName: 'Deluxe',
      roomGallery: [{ url: 'https://example.com/room.jpg' }],
    })
    expect(directoryHotel.description).toBe('Отель')
  })

  it('при повторном открытии показывает и сохраняет собственные поля позиции', async () => {
    const hotel = {
      ...validStay(), id: 9, hotelId: 42, roomCategoryId: 7, name: 'Для клиента',
      stars: 0, address: 'Мой адрес', description: 'Моё описание', roomName: 'Свой номер',
    }
    const w = await open(hotel)
    expect(HotelApi.getRoomCategories).toHaveBeenCalledWith(42)
    await save()
    expect(w.emitted('save')?.[0]).toEqual([hotel])
  })

  it('создаёт черновики справочника в диалоге и отдаёт их редактору', async () => {
    const w = await open(validStay())
    w.findComponent(HotelSelect).vm.$emit('create', 'Rixos')
    await flushPromises()
    w.findAllComponents(components.VSelect)
      .find((select) => select.props('label') === 'Категория номера')?.vm.$emit('update:modelValue', 'new')
    await flushPromises()
    w.findAllComponents(components.VTextField)
      .find((field) => field.props('label') === 'Название номера')?.vm.$emit('update:modelValue', 'Family Suite')
    await flushPromises()
    expect(document.body.textContent).toContain('будет добавлен в справочник')
    await save()
    expect(w.emitted('save')?.[0]?.[0]).toMatchObject({
      hotelId: null, roomCategoryId: null,
      newHotel: { name: 'Rixos', stars: 3 },
      newRoomCategory: { name: 'Family Suite' },
    })
    expect(HotelApi.getRoomCategories).not.toHaveBeenCalled()
    expect(HotelApi.search).not.toHaveBeenCalled()
  })

  it('не сохраняет выезд в дату заезда, нечисловую цену и сбор без валюты', async () => {
    const w = await open({
      ...validStay(), hotelId: 42, roomCategoryId: 7, name: 'Отель',
      checkOut: '2026-05-14', price: '1,25', serviceFee: '9',
    })
    await save()
    expect(w.emitted('save')).toBeUndefined()
    expect(document.body.textContent).toContain('Выезд должен быть позже заезда')
    expect(document.body.textContent).toContain('Укажите сумму в десятичной записи с точкой')
    expect(document.body.textContent).toContain('Укажите валюту сбора')
  })
})
