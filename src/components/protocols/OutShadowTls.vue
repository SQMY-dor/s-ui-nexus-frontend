<template>
  <v-card subtitle="ShadowTls">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-select v-model="version" hide-details :items="[1, 2, 3]" :label="$t('version')" />
      </v-col>
      <v-col v-if="version > 1" cols="12" sm="6" md="4">
        <v-text-field
          v-model="model.password"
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
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { type Outbound, type ShadowTLS } from '@/types/outbounds'

const props = defineProps<{
  data?: Outbound | ShadowTLS
}>()

const model = computed<ShadowTLS>(() => (props.data ?? {}) as ShadowTLS)
const showPassword = ref(false)

const version = computed<1 | 2 | 3>({
  get() {
    return model.value.version ?? 3
  },
  set(v: 1 | 2 | 3) {
    if (!props.data) {
      return
    }
    model.value.version = v
    if (v === 1) {
      delete model.value.password
    } else if (model.value.password === undefined) {
      model.value.password = ''
    }
  },
})
</script>
