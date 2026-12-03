<template>
  <v-card>
    <v-card-subtitle v-if="direction != 'out_json'">AnyTls</v-card-subtitle>
    <v-row v-if="direction == 'in'">
      <v-col cols="12" sm="8">
        <v-textarea
          label="Padding scheme"
          auto-grow
          hide-details
          v-model="padding_scheme">
        </v-textarea>
      </v-col>
    </v-row>
    <v-row v-else>
      <v-col cols="12" sm="8" v-if="direction == 'out'">
        <v-text-field
          :label="$t('types.pw')"
          :type="showPassword ? 'text' : 'password'"
          hide-details
          v-model="data.password">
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
        <v-text-field
          :label="$t('types.anytls.idleInterval')"
          type="number"
          min="0"
          hide-details
          :suffix="$t('date.s')"
          v-model.number="idleInterval">
        </v-text-field>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          :label="$t('types.anytls.idleTimeout')"
          type="number"
          min="0"
          hide-details
          :suffix="$t('date.s')"
          v-model.number="idleTimeout">
        </v-text-field>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          :label="$t('types.anytls.minIdle')"
          type="number"
          min="0"
          hide-details
          v-model.number="minIdle">
        </v-text-field>
      </v-col>
    </v-row>
  </v-card>
</template>

<script lang="ts">
import { formatDuration, parseDuration } from '../helpers'
export default {
  props: ['data', 'direction'],
  data() {
    return {
      showPassword: false,
    }
  },
  computed: {
    padding_scheme: {
      get() { return this.data?.padding_scheme?.length > 0 ? this.data.padding_scheme.join("\n") : '' },
      set(v:string) { this.data.padding_scheme = v.length > 0 ? v.split("\n") : undefined }
    },
    idleInterval: {
      get() { return parseDuration(this.data?.idle_session_check_interval, 's', 30) },
      set(v:number) { this.data.idle_session_check_interval = formatDuration(v, 's', 1) }
    },
    idleTimeout: {
      get() { return parseDuration(this.data?.idle_session_timeout, 's', 30) },
      set(v:number) { this.data.idle_session_timeout = formatDuration(v, 's', 1) }
    },
    minIdle: {
      get() { return this.data?.min_idle_session != undefined ? this.data.min_idle_session : 0 },
      set(v:number) { this.data.min_idle_session = Number.isFinite(v) && v > 0 ? Math.trunc(v) : undefined }
    }
  }
}
</script>
