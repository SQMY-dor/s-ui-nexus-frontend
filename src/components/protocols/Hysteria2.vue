<template>
  <v-card subtitle="Hysteria2">
    <v-row>
      <v-col cols="12" sm="6" md="4" v-if="direction == 'in'">
        <v-switch v-model="data.ignore_client_bandwidth" color="primary" :label="$t('types.hy.ignoreBw')" hide-details></v-switch>
      </v-col>
      <v-col cols="12" sm="6" md="4" v-if="!data.ignore_client_bandwidth">
        <v-text-field
        :label="$t('stats.upload')"
        hide-details
        type="number"
        :suffix="$t('stats.Mbps')"
        min="0"
        v-model.number="up_mbps">
        </v-text-field>
      </v-col>
      <v-col cols="12" sm="6" md="4" v-if="!data.ignore_client_bandwidth">
        <v-text-field
        :label="$t('stats.download')"
        hide-details
        type="number"
        :suffix="$t('stats.Mbps')"
        min="0"
        v-model.number="down_mbps">
        </v-text-field>
      </v-col>
    </v-row>
    <v-row>
      <v-col cols="12" sm="6" md="4" v-if="data.obfs != undefined">
      <v-text-field
        :label="$t('types.hy.obfs')"
        :type="showObfs ? 'text' : 'password'"
        hide-details
        v-model="data.obfs.password">
          <template #append-inner>
            <v-btn
              type="button"
              :icon="showObfs ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
              variant="text"
              size="x-small"
              :aria-label="showObfs ? $t('ui.hidePassword') : $t('ui.showPassword')"
              :aria-pressed="showObfs"
              @click="showObfs = !showObfs"
            />
          </template>
        </v-text-field>
      </v-col>
    </v-row>
    <template v-if="direction == 'in'">
      <v-card subtitle="Hysteria2 Masquerade" v-if="data.masquerade != undefined">
        <v-row>
          <v-col cols="12" sm="6" md="4">
            <v-select v-model="masqueradeType" hide-details :label="$t('type')" :items="masqTypes"></v-select>
          </v-col>
          <v-col cols="12" sm="8" v-if="masqueradeType == ''">
            <v-text-field
            label="HTTP3 server on auth fails"
            placeholder="file:///var/www | http://127.0.0.1:8080"
            v-model="data.masquerade"
            hide-details>
            </v-text-field>
          </v-col>
          <v-col cols="12" sm="8" v-if="masqueradeType == 'file'">
            <v-text-field
            label="File server root directory"
            placeholder="/var/www"
            v-model="data.masquerade.directory"
            hide-details>
            </v-text-field>
          </v-col>
          <v-col cols="12" sm="6" md="4" v-if="masqueradeType == 'string'">
            <v-text-field
            label="HTTP Code"
            type="number"
            min="100"
            max="599"
            v-model.number="data.masquerade.status_code"
            hide-details>
            </v-text-field>
          </v-col>
        </v-row>
        <v-row v-if="masqueradeType == 'proxy'">
          <v-col cols="12" sm="6">
            <v-text-field
            label="Target URL"
            placeholder="http://example.com:8080"
            v-model="data.masquerade.url"
            hide-details>
            </v-text-field>
          </v-col>
          <v-col cols="12" sm="6" md="4">
            <v-switch
            label="Rewrite Host"
            v-model="data.masquerade.rewrite_host"
            color="primary"
            hide-details>
            </v-switch>
          </v-col>
        </v-row>
        <template v-if="masqueradeType == 'string'">
          <v-row>
            <v-col cols="12" sm="8">
              <v-text-field
              label="Content"
              v-model="data.masquerade.content"
              hide-details>
              </v-text-field>
            </v-col>
          </v-row>
          <Headers :data="data.masquerade" />
        </template>
      </v-card>
    </template>
    <template v-else>
      <v-row>
        <v-col cols="12" sm="6" md="4">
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
          <Network :data="data" />
        </v-col>
        <v-col cols="12" sm="8" v-if="optionMPort">
          <v-text-field
            :label="$t('rule.portRange') + ' ' + $t('commaSeparated')"
            v-model="server_ports">
          </v-text-field>
        </v-col>
        <v-col cols="12" sm="6" md="4" v-if="optionMPort">
          <v-text-field
            :label="$t('ruleset.interval')"
            type="number"
            min="0"
            :suffix="$t('date.s')"
            v-model.number="hop_interval">
          </v-text-field>
        </v-col>
      </v-row>
    </template>
    <v-card-actions>
      <v-spacer></v-spacer>
      <v-menu v-model="menu" :close-on-content-click="false" location="start">
        <template v-slot:activator="{ props }">
          <v-btn v-bind="props" hide-details variant="tonal">{{ $t('types.hy.hy2Options') }}</v-btn>
        </template>
        <v-card>
          <v-list>
            <v-list-item>
              <v-switch v-model="optionObfs" color="primary" :label="$t('types.hy.obfs')" hide-details></v-switch>
            </v-list-item>
            <template v-if="direction == 'in'">
              <v-list-item>
                <v-switch v-model="optionMasq" color="primary" label="Masquerade" hide-details></v-switch>
              </v-list-item>
            </template>
            <template v-else>
              <v-list-item>
                <v-switch v-model="optionMPort" color="primary" :label="$t('rule.portRange')" hide-details></v-switch>
              </v-list-item>
            </template>
          </v-list>
        </v-card>
      </v-menu>
    </v-card-actions>
  </v-card>
</template>

<script lang="ts">
import Network from '@/components/Network.vue'
import Headers from '@/components/Headers.vue'
import { formatDuration, parseDuration } from '../helpers'

export default {
  props: ['direction', 'data'],
  data() {
    return {
      menu: false,
      showObfs: false,
      showPassword: false,
    }
  },
  computed: {
    masqTypes() {
      return [
        { title: this.$t('rule.simple'), value: '' },
        { title: "File server", value: "file" },
        { title: "Reverse Proxy", value: "proxy" },
        { title: "Fixed response", value: "string" },
      ]
    },
    down_mbps: {
      get() { return this.$props.data.down_mbps?? 0 },
      set(v:number) { this.$props.data.down_mbps = Number.isFinite(v) && v > 0 ? v : undefined }
    },
    up_mbps: {
      get() { return this.$props.data.up_mbps?? 0 },
      set(v:number) { this.$props.data.up_mbps = Number.isFinite(v) && v > 0 ? v : undefined }
    },
    server_ports: {
      get(): string { return this.$props.data.server_ports?.join(',') ?? '' },
      set(v:string) { this.$props.data.server_ports = v.length > 0 ? v.split(',') : [] }
    },
    masqueradeType: {
      get() {
        const m = this.$props.data.masquerade
        return m && typeof m === 'object' ? m.type ?? '' : ''
      },
      set(v:string) {
        if (v == '') {
          this.$props.data.masquerade = ''
        } else {
          this.$props.data.masquerade = { type: v }
        }
      }
    },
    hop_interval: {
      get() { return parseDuration(this.$props.data.hop_interval, 's', 0) },
      set(v:number) { this.$props.data.hop_interval = formatDuration(v, 's', 1) }
    },
    optionObfs: {
      get(): boolean { return this.$props.data.obfs != undefined },
      set(v:boolean) { this.$props.data.obfs = v ? { type: "salamander", password: "" } : undefined }
    },
    optionMasq: {
      get(): boolean { return this.$props.data.masquerade != undefined },
      set(v:boolean) { this.$props.data.masquerade = v ? "" : undefined }
    },
    optionMPort: {
      get(): boolean { return this.$props.data.server_ports != undefined },
      set(v:boolean) { this.$props.data.server_ports = v ? [] : undefined }
    }
  },
  components: { Network, Headers }
}
</script>