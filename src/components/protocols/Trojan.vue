<template>
  <v-card subtitle="Trojan">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="data.password"
          :type="showPassword ? 'text' : 'password'"
          :label="$t('types.pw')"
          hide-details>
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
        <Network :data="data" />
      </v-col>
    </v-row>
  </v-card>
</template>

<script lang="ts">
import Network from '@/components/Network.vue'

export default {
  props: ['data'],
  data() {
    return {
      showPassword: false,
    }
  },
  components: { Network }
}
</script>
