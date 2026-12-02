<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { HotelApi } from '@/api/hotel'
import type { DirectoryHotel, RoomCategory } from '@/api/types/hotel'
import type { Currency, Hotel, Image } from '@/api/types/offer'
import DateField from '@/components/common/DateField.vue'
import HotelSelect from '@/components/common/HotelSelect.vue'
import {
  blankHotel, STAR_OPTIONS, hotelAmountRule, hotelDateRule, hotelCheckOutRule, hotelFeeRule,
  hotelFeeCurrencyRule, prepareHotel, selectHotel, selectRoomCategory, startNewHotel,
  startNewRoomCategory,
} from '@/helpers/hotel'
import { required } from '@/helpers/rules'

const props = defineProps<{ modelValue: boolean; hotel: Hotel }>()
const emit = defineEmits<{ 'update:modelValue': [open: boolean]; save: [hotel: Hotel] }>()

const CURRENCIES: Currency[] = ['RUB', 'USD', 'EUR', 'TRY']
const NEW_ROOM = 'new'
const draft = ref<Hotel>(blankHotel())
const selected = ref<DirectoryHotel | null>(null)
const categories = ref<RoomCategory[]>([])
const loadingCategories = ref(false)
const categoryError = ref(false)
const form = ref<{ validate: () => Promise<{ valid: boolean }> }>()

watch(() => props.modelValue, (open) => {
  if (!open) return
  const h = props.hotel
  draft.value = {
    ...h,
    gallery: h.gallery.map((image) => ({ ...image })),
    roomGallery: h.roomGallery.map((image) => ({ ...image })),
  }
  selected.value = h.hotelId === null ? null : {
    id: h.hotelId,
    name: h.name,
    stars: h.stars,
    address: h.address,
    description: h.description,
    photoUrls: h.gallery.map(({ url }) => url),
  }
}, { immediate: true })

watch(() => [props.modelValue, draft.value.hotelId] as const, async ([open, hotelId], _, onCleanup) => {
  let active = true
  onCleanup(() => { active = false })
  categories.value = []
  categoryError.value = false
  loadingCategories.value = open && hotelId !== null
  if (!open || hotelId === null) return
  try {
    const result = await HotelApi.getRoomCategories(hotelId)
    if (active) categories.value = result
  } catch {
    if (active) categoryError.value = true
  } finally {
    if (active) loadingCategories.value = false
  }
}, { immediate: true })

const roomOptions = computed(() => {
  const items = categories.value.map(({ id, name }) => ({ title: name, value: id as number | string }))
  const h = draft.value
  if (h.roomCategoryId !== null && !items.some(({ value }) => value === h.roomCategoryId)) {
    items.unshift({ title: h.roomName || `Категория №${h.roomCategoryId}`, value: h.roomCategoryId })
  }
  items.push({ title: 'Новая категория', value: NEW_ROOM })
  return items
})
const roomSelection = computed(() => draft.value.newRoomCategory ? NEW_ROOM : draft.value.roomCategoryId)
const hotelSelected = computed(() => draft.value.hotelId !== null || draft.value.newHotel !== null)
const photoSections = computed<{ label: string; photos: Image[] }[]>(() => [
  { label: 'Фото отеля', photos: draft.value.gallery },
  { label: 'Фото номера', photos: draft.value.roomGallery },
])

function useHotel(hotel: DirectoryHotel | null) {
  selected.value = hotel
  selectHotel(draft.value, hotel)
}

function createHotel(name: string) {
  selected.value = null
  startNewHotel(draft.value, name)
}

function useCategory(id: number | string | null) {
  if (id === roomSelection.value) return
  if (id === NEW_ROOM) startNewRoomCategory(draft.value)
  else selectRoomCategory(draft.value, categories.value.find((category) => category.id === id) ?? null)
}

function close() {
  emit('update:modelValue', false)
}

async function save() {
  const result = await form.value?.validate()
  if (!result?.valid) return
  emit('save', prepareHotel(draft.value))
  close()
}
</script>

<template>
  <v-dialog :model-value="modelValue" max-width="680" scrollable @update:model-value="emit('update:modelValue', $event)">
    <v-card v-if="modelValue">
      <v-card-title>{{ draft.id ? 'Редактирование отеля' : 'Отель' }}</v-card-title>
      <v-card-text>
        <v-form ref="form" @submit.prevent="save">
          <v-row dense>
            <v-col cols="12">
              <HotelSelect
                :hotel="selected"
                :new-name="draft.newHotel?.name ?? null"
                :rules="[() => hotelSelected || 'Выберите отель']"
                @select="useHotel"
                @create="createHotel"
              />
              <p v-if="draft.newHotel" class="text-caption">Отель будет добавлен в справочник</p>
            </v-col>
            <v-col cols="8"><v-text-field v-model="draft.name" label="Название" :rules="[required]" /></v-col>
            <v-col cols="4"><v-select v-model="draft.stars" :items="STAR_OPTIONS" label="Звёзды" :rules="[required]" /></v-col>
            <v-col cols="12"><v-text-field v-model="draft.address" label="Адрес" /></v-col>
            <v-col cols="12"><v-textarea v-model="draft.description" label="Описание отеля" rows="2" /></v-col>
            <v-col cols="12">
              <v-select
                :model-value="roomSelection"
                :items="roomOptions"
                :loading="loadingCategories"
                :disabled="!hotelSelected || loadingCategories"
                :rules="[required]"
                label="Категория номера"
                @update:model-value="useCategory"
              />
              <p v-if="categoryError" class="text-error text-caption">Не удалось загрузить категории</p>
              <p v-if="draft.newRoomCategory" class="text-caption">Категория будет добавлена в справочник</p>
            </v-col>
            <v-col cols="12"><v-text-field v-model="draft.roomName" label="Название номера" :rules="draft.newRoomCategory ? [required] : []" /></v-col>
            <v-col cols="12"><v-textarea v-model="draft.roomDescription" label="Описание номера" rows="2" /></v-col>
            <v-col cols="6"><DateField v-model="draft.checkIn" label="Заезд" :hide-details="false" :rules="[() => hotelDateRule(draft.checkIn)]" /></v-col>
            <v-col cols="6"><DateField v-model="draft.checkOut" label="Выезд" :min="draft.checkIn" :hide-details="false" :rules="[() => hotelCheckOutRule(draft.checkIn, draft.checkOut)]" /></v-col>
            <v-col cols="6"><v-text-field v-model="draft.price" label="Цена" inputmode="decimal" :rules="[required, hotelAmountRule]" /></v-col>
            <v-col cols="6"><v-select v-model="draft.currency" :items="CURRENCIES" label="Валюта" :rules="[required]" /></v-col>
            <v-col cols="6"><v-text-field v-model="draft.serviceFee" label="Сервисный сбор" inputmode="decimal" :rules="[() => hotelFeeRule(draft.serviceFee, draft.serviceFeeCurrency)]" /></v-col>
            <v-col cols="6"><v-select v-model="draft.serviceFeeCurrency" :items="CURRENCIES" label="Валюта сбора" clearable :rules="[() => hotelFeeCurrencyRule(draft.serviceFee, draft.serviceFeeCurrency)]" /></v-col>
            <v-col cols="12"><v-textarea v-model="draft.managerComment" label="Комментарий менеджера" rows="2" /></v-col>
            <v-col v-for="section in photoSections" :key="section.label" cols="12">
              <h3 class="text-subtitle-2 mb-2">{{ section.label }}</h3>
              <div v-for="(photo, i) in section.photos" :key="i" class="d-flex ga-2 align-start">
                <v-text-field v-model="photo.url" :label="`Ссылка на фото ${i + 1}`" />
                <v-btn icon="mdi-delete" size="small" variant="text" :aria-label="`Удалить фото ${i + 1}`" @click="section.photos.splice(i, 1)" />
              </div>
              <v-btn size="small" variant="text" prepend-icon="mdi-plus" @click="section.photos.push({ url: '' })">Добавить фото</v-btn>
            </v-col>
          </v-row>
        </v-form>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="close">Отмена</v-btn>
        <v-btn color="primary" variant="flat" @click="save">Сохранить</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
