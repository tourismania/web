<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Hotel } from '@/api/types/offer'
import { computeNights, pluralizeNights } from '@/helpers/hotel'

const props = defineProps<{ hotel: Hotel }>()

const currentImage = ref(0)

const currencySymbol: Record<string, string> = {
  RUB: '₽',
  USD: '$',
  EUR: '€',
  TRY: '₺',
}

function formatPrice(price: string, currency: string): string {
  return `${Number(price).toLocaleString('ru-RU')} ${currencySymbol[currency] ?? currency}`
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ru-RU', { day: '2-digit', month: 'short', timeZone: 'UTC' })
}

const nightsLabel = computed(() =>
  pluralizeNights(computeNights(props.hotel.checkIn, props.hotel.checkOut)),
)
</script>

<template>
  <div class="hotel-card">
    <!-- Image Gallery -->
    <div class="hotel-card__gallery" v-if="hotel.gallery.length > 0">
      <div class="hotel-card__image-wrap">
        <img
          :src="hotel.gallery[currentImage]?.url"
          :alt="hotel.name"
          class="hotel-card__image"
        />
      </div>
      <div v-if="hotel.gallery.length > 1" class="hotel-card__thumbs">
        <div
          v-for="(img, i) in hotel.gallery"
          :key="i"
          class="hotel-card__thumb"
          :class="{ active: i === currentImage }"
          @click="currentImage = i"
        >
          <img :src="img.url" :alt="`Фото ${i + 1}`" />
        </div>
      </div>
    </div>

    <!-- Info -->
    <div class="hotel-card__info">
      <div class="hotel-card__header">
        <div>
          <h3 class="hotel-card__name">{{ hotel.name }}</h3>
          <div v-if="hotel.stars > 0" :aria-label="`${hotel.stars} звёзд`">
            <v-icon v-for="i in hotel.stars" :key="i" icon="mdi-star" size="small" color="amber" />
          </div>
          <div v-if="hotel.address" class="hotel-card__address">
            <v-icon icon="mdi-map-marker-outline" size="small" class="mr-1" />
            {{ hotel.address }}
          </div>
        </div>
        <div class="hotel-card__price-block">
          <div class="hotel-card__price">{{ formatPrice(hotel.price, hotel.currency) }}</div>
          <div v-if="Number(hotel.serviceFee) > 0" class="hotel-card__service-fee">
            + сбор {{ formatPrice(hotel.serviceFee, hotel.serviceFeeCurrency ?? hotel.currency) }}
          </div>
        </div>
      </div>

      <p v-if="hotel.description" class="hotel-card__description">{{ hotel.description }}</p>

      <p class="hotel-card__stay">
        {{ formatDate(hotel.checkIn) }} — {{ formatDate(hotel.checkOut) }} · {{ nightsLabel }}
      </p>

      <div v-if="hotel.roomName || hotel.roomDescription || hotel.roomGallery.length" class="hotel-card__room">
        <v-chip v-if="hotel.roomName" size="small" variant="tonal" color="teal-lighten-1" prepend-icon="mdi-bed-outline">
          {{ hotel.roomName }}
        </v-chip>
        <p v-if="hotel.roomDescription" class="hotel-card__description">{{ hotel.roomDescription }}</p>
        <div v-if="hotel.roomGallery.length" class="hotel-card__thumbs" aria-label="Фото номера">
          <a v-for="(image, index) in hotel.roomGallery" :key="index" :href="image.url" target="_blank" rel="noopener noreferrer" class="hotel-card__thumb">
            <img :src="image.url" :alt="`Фото номера ${index + 1}`" loading="lazy" />
          </a>
        </div>
      </div>

      <div v-if="hotel.managerComment" class="hotel-card__comment">
        <v-icon icon="mdi-comment-text-outline" size="small" class="mr-1" />
        {{ hotel.managerComment }}
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '@/assets/variables';

.hotel-card {
  background: rgba(0, 18, 17, 0.85);
  border: 1px solid rgba(54, 170, 184, 0.22);
  border-radius: 16px;
  overflow: hidden;
  transition:
    border-color 0.25s,
    background 0.25s;

  &:hover {
    background: rgba(0, 22, 21, 0.92);
    border-color: rgba(54, 170, 184, 0.45);
  }

  &__gallery {
    position: relative;
  }

  &__image-wrap {
    position: relative;
    height: 240px;
    overflow: hidden;
  }

  &__image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.4s ease;

    .hotel-card:hover & {
      transform: scale(1.02);
    }
  }

  &__thumbs {
    display: flex;
    gap: 4px;
    padding: 4px;
    background: rgba(0, 10, 10, 0.7);
  }

  &__thumb {
    width: 48px;
    height: 36px;
    border-radius: 4px;
    overflow: hidden;
    cursor: pointer;
    opacity: 0.5;
    transition: opacity 0.2s;
    border: 1px solid transparent;

    &.active {
      opacity: 1;
      border-color: variables.$color-blue;
    }

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &__info {
    padding: 20px;
  }

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 12px;
  }

  &__index {
    font-size: 11px;
    color: rgba(255, 255, 255, 0.3);
    font-weight: 600;
    letter-spacing: 1px;
    margin-bottom: 4px;
  }

  &__name {
    font-size: 18px;
    font-weight: 700;
    color: #fff;
    margin: 0;
  }

  &__address {
    font-size: 12px;
    color: rgba(255, 255, 255, 0.45);
    margin-top: 4px;
    display: flex;
    align-items: center;
  }

  &__price-block {
    text-align: right;
    flex-shrink: 0;
  }

  &__price {
    font-size: 20px;
    font-weight: 700;
    color: variables.$color-yellow;
  }

  &__service-fee {
    font-size: 11px;
    color: rgba(255, 255, 255, 0.35);
    margin-top: 2px;
  }

  &__description {
    white-space: pre-wrap;
    font-size: 13px;
    color: rgba(255, 255, 255, 0.6);
    line-height: 1.6;
    margin-bottom: 12px;
  }

  &__stay {
    margin: 12px 0;
  }

  &__room {
    margin-top: 12px;
  }

  &__comment {
    padding-top: 12px;
    border-top: 1px solid rgba(255, 255, 255, 0.06);
    font-size: 13px;
    color: rgba(255, 255, 255, 0.5);
    display: flex;
    align-items: flex-start;
  }
}
</style>
