<template>
  <v-card subtitle="Selector">
    <v-row>
      <v-col cols="12" sm="6">
        <v-combobox
          v-model="model.outbounds"
          :items="tags"
          :label="$t('pages.outbounds')"
          multiple
          chips
          hide-details
          @update:model-value="updateDefault"
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-combobox
          v-model="model.default"
          :items="model.outbounds"
          :label="$t('types.lb.defaultOut')"
          clearable
          hide-details
        />
      </v-col>
      <v-col cols="12" sm="6">
        <v-switch
          v-model="model.interrupt_exist_connections"
          color="primary"
          :label="$t('types.lb.interruptConn')"
          hide-details
        />
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { type Outbound, type Selector } from '@/types/outbounds'

const props = defineProps<{
  data?: Outbound | Selector
  tags?: string[]
}>()

const model = computed<Selector>(() => (props.data ?? {}) as Selector)

function updateDefault(): void {
  if (!props.data) {
    return
  }
  if (model.value.default !== undefined && !model.value.outbounds?.includes(model.value.default)) {
    delete model.value.default
  }
}
</script>
