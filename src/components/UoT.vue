<template>
  <v-select
    hide-details
    label="UDP over TCP"
    :items="versions"
    v-model="udp_over_tcp">
  </v-select>
</template>

<script lang="ts">
export default {
  props: ['data'],
  computed: {
    versions() {
      return [
        { title: this.$t('disable'), value: 0 },
        { title: "1", value: 1 },
        { title: "2", value: 2 },
      ]
    },
    udp_over_tcp: {
      get(): number {
        const uot = this.$props.data?.udp_over_tcp
        if (uot === true) return 2
        if (uot && typeof uot === 'object' && uot.enabled) return uot.version ?? 2
        return 0
      },
      set(v: number) { this.$props.data.udp_over_tcp = v > 0 ? { enabled: true, version: v } : undefined }
    }
  }
}
</script>