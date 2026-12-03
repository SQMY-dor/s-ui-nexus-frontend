<template>
  <v-card subtitle="Tor">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-text-field v-model="data.executable_path" :label="$t('types.tor.execPath')" hide-details></v-text-field>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field v-model="data.data_directory" :label="$t('types.tor.dataDir')" hide-details></v-text-field>
      </v-col>
    </v-row>
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-text-field v-model="extra_args" :label="$t('types.tor.extArgs') + ' ' + $t('commaSeparated')" hide-details></v-text-field>
      </v-col>
    </v-row>
    <div class="v-card-subtitle" style="margin: 10px;">Torrc
      <v-chip color="primary" density="compact" variant="elevated" @click="add_torrc_option"><v-icon icon="mdi-plus" /></v-chip>
    </div>
    <v-row v-for="(torrc, index) in rows" :key="torrc.id">
      <v-col cols="auto" align-self="center" justify-self="center">
        <v-icon @click="del_torrc_option(index)" color="error" icon="mdi-delete" />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          :label="$t('objects.key')"
          hide-details
          v-model="torrc.name"
          @update:model-value="syncToData">
        </v-text-field>
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          :label="$t('objects.value')"
          hide-details
          v-model="torrc.value"
          @update:model-value="syncToData">
        </v-text-field>
      </v-col>
    </v-row>
  </v-card>
</template>

<script lang="ts">
import { parseKeyValueMap, serializeKeyValueMap } from '../helpers'

type TorrcRow = {
  id: number
  name: string
  value: string
}

let nextTorrcRowId = 1

export default {
  props: ['data'],
  data() {
    return {
      rows: [] as TorrcRow[],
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
    'data.torrc': {
      deep: true,
      handler() {
        this.syncFromData(this.$props.data, false)
      },
    },
  },
  methods: {
    syncFromData(target: any, forceReset: boolean) {
      const refChanged = target !== this.lastDataRef
      const parsed = parseKeyValueMap(target?.torrc, false)
      const serialized = JSON.stringify(serializeKeyValueMap(parsed, false) ?? null)
      if (!forceReset && !refChanged && serialized === this.lastSerialized) return
      this.lastDataRef = target
      this.lastSerialized = serialized
      this.rows = parsed.map((entry, idx) => ({
        id: forceReset || refChanged ? nextTorrcRowId++ : (this.rows[idx]?.id ?? nextTorrcRowId++),
        name: entry.name,
        value: entry.value,
      }))
    },
    syncToData() {
      if (!this.$props.data) return
      const serialized = serializeKeyValueMap(this.rows, false)
      this.lastDataRef = this.$props.data
      this.lastSerialized = JSON.stringify(serialized ?? null)
      this.$props.data.torrc = serialized
    },
    add_torrc_option() {
      this.rows.push({ id: nextTorrcRowId++, name: '', value: '' })
    },
    del_torrc_option(i: number) {
      this.rows.splice(i, 1)
      this.syncToData()
    },
  },
  computed: {
    extra_args: {
      get() { return this.$props.data?.extra_args?.join(',') ?? '' },
      set(v: string) {
        if (!this.$props.data) return
        this.$props.data.extra_args = v.length > 0 ? v.split(',') : undefined
      }
    },
  },
}
</script>
