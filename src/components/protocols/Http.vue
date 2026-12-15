<template>
  <v-card subtitle="HTTP">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-text-field v-model="username" :label="$t('types.un')" hide-details />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="password"
          :label="$t('types.pw')"
          :type="showPassword ? 'text' : 'password'"
          hide-details
        >
          <template #append-inner>
            <v-btn
              type="button"
              :icon="showPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
              variant="text"
              size="x-small"
              :aria-label="showPassword ? $t('ui.hidePassword') : $t('ui.showPassword')"
              :aria-pressed="showPassword"
              @click="showPassword = !showPassword"
            />
          </template>
        </v-text-field>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field v-model="model.path" :label="$t('transport.path')" hide-details />
      </v-col>
    </v-row>
    <Headers :data="model" />
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import Headers from '@/components/Headers.vue'
import { type HTTP, type Outbound } from '@/types/outbounds'

const props = defineProps<{
  data?: Outbound | HTTP
}>()

const model = computed<HTTP>(() => (props.data ?? {}) as HTTP)
const showPassword = ref(false)

const username = computed<string>({
  get() {
    return model.value.username && model.value.username.length > 0 ? model.value.username : ''
  },
  set(v: string) {
    if (!props.data) {
      return
    }
    model.value.username = v.length > 0 ? v : undefined
  },
})

const password = computed<string>({
  get() {
    return model.value.password && model.value.password.length > 0 ? model.value.password : ''
  },
  set(v: string) {
    if (!props.data) {
      return
    }
    model.value.password = v.length > 0 ? v : undefined
  },
})
</script>
