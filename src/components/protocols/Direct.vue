<template>
  <v-card subtitle="Direct">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <Network :data="data" />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
        :label="$t('types.direct.overrideAddr')"
        hide-details
        v-model="data.override_address">
        </v-text-field>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
        :label="$t('types.direct.overridePort')"
        type="number"
        min="0"
        hide-details
        v-model.number="override_port">
        </v-text-field>
      </v-col>
    </v-row>
  </v-card>
</template>

<script lang="ts">
import Network from '@/components/Network.vue'

export default {
  props: ['data'],
  data() {
    return {}
  },
  computed: {
    override_port: {
      get() { return this.$props.data?.override_port ? this.$props.data.override_port : '' },
      set(newValue: any) {
        const n = newValue === '' || newValue == null ? Number.NaN : Number(newValue)
        this.$props.data.override_port = Number.isInteger(n) && n >= 1 && n <= 65535 ? n : undefined
      }
    },
  },
  components: { Network }
}
</script>