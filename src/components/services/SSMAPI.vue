<template>
  <v-card style="padding: 8px;" rounded="xl" class="border">
    <v-card-subtitle>Shadowsocks API
      <v-chip color="primary" density="compact" variant="elevated" @click="add_server"><v-icon icon="mdi-plus" /></v-chip>
    </v-card-subtitle>
    <v-row v-for="(server, index) in rows" :key="server.id">
      <v-col cols="auto" align-self="center" justify-self="center">
        <v-icon @click="del_server(index)" color="error" icon="mdi-delete" />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          :label="$t('transport.path')"
          hide-details
          v-model="server.name"
          @update:model-value="syncToData">
        </v-text-field>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-select
          :label="$t('objects.inbound')"
          hide-details
          :items="ssTags ?? []"
          v-model="server.value"
          @update:model-value="syncToData">
        </v-select>
      </v-col>
    </v-row>
  </v-card>
</template>

<script lang="ts">
import { parseKeyValueMap, serializeKeyValueMap } from '../helpers'

type ServerRow = {
  id: number
  name: string
  value: string
}

let nextServerRowId = 1

export default {
  props: ['data', 'ssTags'],
  data() {
    return {
      rows: [] as ServerRow[],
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
    'data.servers': {
      deep: true,
      handler() {
        this.syncFromData(this.$props.data, false)
      },
    },
  },
  methods: {
    syncFromData(target: any, forceReset: boolean) {
      const refChanged = target !== this.lastDataRef
      const parsed = parseKeyValueMap(target?.servers, false)
      const serialized = JSON.stringify(serializeKeyValueMap(parsed, false) ?? null)
      if (!forceReset && !refChanged && serialized === this.lastSerialized) return
      this.lastDataRef = target
      this.lastSerialized = serialized
      this.rows = parsed.map((entry, idx) => ({
        id: forceReset || refChanged ? nextServerRowId++ : (this.rows[idx]?.id ?? nextServerRowId++),
        name: entry.name,
        value: entry.value,
      }))
    },
    syncToData() {
      if (!this.$props.data) return
      const serialized = serializeKeyValueMap(this.rows, false)
      this.lastDataRef = this.$props.data
      this.lastSerialized = JSON.stringify(serialized ?? null)
      this.$props.data.servers = serialized
    },
    add_server() {
      const existing = new Set(this.rows.map(r => r.name))
      let suffix = this.rows.length
      let path = `/ss${suffix}`
      while (existing.has(path)) {
        suffix++
        path = `/ss${suffix}`
      }
      this.rows.push({
        id: nextServerRowId++,
        name: path,
        value: this.$props.ssTags?.[0] || '',
      })
      this.syncToData()
    },
    del_server(i: number) {
      this.rows.splice(i, 1)
      this.syncToData()
    },
  },
}
</script>
