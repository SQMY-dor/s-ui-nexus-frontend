<template>
  <v-card>
    <v-card-text>
      <v-card-subtitle>
        {{ $t('objects.headers') }}
        <v-chip color="primary" density="compact" variant="elevated" @click="add_header">
          <v-icon icon="mdi-plus" />
        </v-chip>
      </v-card-subtitle>
      <v-row v-for="(header, index) in rows" :key="header.id">
        <v-col cols="12" sm="6" md="4">
          <v-text-field
            :label="$t('objects.key')"
            hide-details
            v-model="header.name"
            @update:model-value="syncToData">
          </v-text-field>
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-text-field
            :label="$t('objects.value')"
            hide-details
            v-model="header.value"
            @update:model-value="syncToData">
            <template v-slot:append>
              <v-icon @click="del_header(index)" color="error" icon="mdi-delete" />
            </template>
          </v-text-field>
        </v-col>
      </v-row>
    </v-card-text>
  </v-card>
</template>

<script lang="ts">
import { parseKeyValueMap, serializeKeyValueMap } from './helpers'

type HeaderRow = {
  id: number
  name: string
  value: string
}

let nextHeaderRowId = 1

export default {
  props: ['data'],
  data() {
    return {
      rows: [] as HeaderRow[],
      lastSerialized: 'null',
      lastDataRef: null as unknown,
    }
  },
  watch: {
    data: {
      immediate: true,
      handler(nextData: any) {
        this.syncFromData(nextData, true)
      },
    },
    'data.headers': {
      deep: true,
      handler() {
        this.syncFromData(this.$props.data, false)
      },
    },
  },
  methods: {
    syncFromData(target: any, forceReset: boolean) {
      const refChanged = target !== this.lastDataRef
      const parsed = parseKeyValueMap(target?.headers, true)
      const serialized = JSON.stringify(serializeKeyValueMap(parsed, true) ?? null)
      if (!forceReset && !refChanged && serialized === this.lastSerialized) return
      this.lastDataRef = target
      this.lastSerialized = serialized
      this.rows = parsed.map((entry, idx) => ({
        id: forceReset || refChanged ? nextHeaderRowId++ : (this.rows[idx]?.id ?? nextHeaderRowId++),
        name: entry.name,
        value: entry.value,
      }))
    },
    syncToData() {
      if (!this.$props.data) return
      const serialized = serializeKeyValueMap(this.rows, true)
      this.lastDataRef = this.$props.data
      this.lastSerialized = JSON.stringify(serialized ?? null)
      this.$props.data.headers = serialized
    },
    add_header() {
      this.rows.push({ id: nextHeaderRowId++, name: '', value: '' })
    },
    del_header(i: number) {
      this.rows.splice(i, 1)
      this.syncToData()
    },
  },
}
</script>
