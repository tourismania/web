<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { HotelApi } from '@/api/hotel'
import type { DirectoryHotel } from '@/api/types/hotel'
import type { FieldRule } from '@/helpers/rules'

type Choice =
  | { kind: 'directory'; title: string; hotel: DirectoryHotel }
  | { kind: 'new'; title: string; name: string }

const props = defineProps<{
  hotel: DirectoryHotel | null
  newName: string | null
  rules?: FieldRule[]
}>()
const emit = defineEmits<{
  select: [hotel: DirectoryHotel | null]
  create: [name: string]
}>()

const MIN_SEARCH_LENGTH = 2
const SEARCH_DELAY = 300
const search = ref('')
const results = ref<DirectoryHotel[]>([])
const loading = ref(false)
const failed = ref(false)
let revision = 0
let timer: ReturnType<typeof setTimeout> | undefined

function directoryChoice(hotel: DirectoryHotel): Choice {
  return { kind: 'directory', title: hotel.name, hotel }
}

const selected = computed<Choice | null>(() => {
  if (props.hotel) return directoryChoice(props.hotel)
  if (props.newName !== null) return { kind: 'new', title: props.newName, name: props.newName }
  return null
})

const choices = computed<Choice[]>(() => {
  const items = results.value.map(directoryChoice)
  const current = selected.value
  const query = search.value.trim()
  if (current?.kind === 'directory' && !results.value.some(({ id }) => id === current.hotel.id)) {
    items.unshift(current)
  }
  if (current?.kind === 'new') items.unshift(current)
  if (query.length >= MIN_SEARCH_LENGTH && !loading.value && !failed.value
    && query !== current?.title
    && !results.value.some(({ name }) => name.toLowerCase() === query.toLowerCase())) {
    items.push({ kind: 'new', title: `Новый отель «${query}»`, name: query })
  }
  return items
})

function onSearch(value: string | null) {
  search.value = value ?? ''
  const query = search.value.trim()
  const current = ++revision
  clearTimeout(timer)
  results.value = []
  failed.value = false
  loading.value = query.length >= MIN_SEARCH_LENGTH && query !== selected.value?.title
  if (!loading.value) return

  timer = setTimeout(async () => {
    try {
      const result = await HotelApi.search(query)
      if (current === revision) results.value = result.data
    } catch {
      if (current === revision) failed.value = true
    } finally {
      if (current === revision) loading.value = false
    }
  }, SEARCH_DELAY)
}

function change(choice: Choice | null) {
  if (choice?.kind === 'new') {
    if (choice.name !== props.newName) emit('create', choice.name)
  } else {
    const hotel = choice?.hotel ?? null
    if (!hotel || hotel.id !== props.hotel?.id) emit('select', hotel)
  }
}

onBeforeUnmount(() => {
  clearTimeout(timer)
  revision++
})
</script>

<template>
  <v-autocomplete
    :model-value="selected"
    :items="choices"
    :search="search"
    :loading="loading"
    :rules="rules"
    label="Отель из справочника"
    item-title="title"
    :item-value="(item: Choice) => item.kind === 'directory' ? item.hotel.id : item.name"
    density="compact"
    variant="outlined"
    hide-details="auto"
    return-object
    no-filter
    clearable
    @update:search="onSearch"
    @update:model-value="change"
  >
    <template #item="{ props: itemProps, item }">
      <v-list-item
        v-bind="itemProps"
        :subtitle="item.raw.kind === 'directory'
          ? [item.raw.hotel.stars ? `${item.raw.hotel.stars} ★` : 'Без звёзд', item.raw.hotel.address].filter(Boolean).join(' · ')
          : undefined"
      />
    </template>
    <template #no-data>
      <v-list-item :title="failed ? 'Не удалось найти отели' : loading ? 'Поиск…' : 'Введите хотя бы 2 символа'" />
    </template>
  </v-autocomplete>
</template>
