<template>
  <v-row density="compact" class="sui-simple-dns">
    <v-col cols="12" class="v-card-subtitle sui-simple-dns__label">{{ label }}</v-col>
    <v-col :cols="data.type === 'local' ? 12 : 4">
      <v-select
        v-model="data.type"
        hide-details
        :label="$t('type')"
        :items="dnsTypes"
        density="compact"
        :class="data.type !== 'local' ? 'sui-no-gutters' : ''"
        @update:model-value="updateType"
      />
    </v-col>
    <v-col v-if="data.type !== 'local'" cols="5">
      <v-text-field
        v-model="data.server"
        :label="$t('in.addr')"
        density="compact"
        class="sui-no-gutters"
        hide-details
      />
    </v-col>
    <v-col v-if="data.type !== 'local'" cols="3">
      <v-text-field
        v-model.number="data.server_port"
        :label="$t('in.port')"
        density="compact"
        type="number"
        class="sui-no-gutters"
        min="1"
        hide-details
      />
    </v-col>
  </v-row>
</template>

<script setup lang="ts">
interface SimpleDnsTarget {
  type?: string
  server?: string
  server_port?: number
}

const props = defineProps<{
  data: SimpleDnsTarget
  label?: string
}>()

const dnsTypes: readonly string[] = ['udp', 'tcp', 'local', 'tls', 'quic', 'h3']

const updateType = (nextType: string): void => {
  if (nextType === 'local') {
    delete props.data.server
    delete props.data.server_port
  }
}
</script>

<style scoped>
.sui-simple-dns__label {
  margin-block-start: -5px;
}

.sui-simple-dns :deep(.sui-no-gutters .v-field__input),
.sui-simple-dns :deep(.sui-no-gutters .v-field) {
  text-align: center;
  padding-inline-end: 0;
}
</style>
