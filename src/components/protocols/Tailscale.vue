<template>
  <v-card subtitle="Tailscale">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-switch v-model="model.ephemeral" color="primary" :label="$t('types.ts.ephemeral')" />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-switch
          v-model="model.accept_routes"
          color="primary"
          :label="$t('types.ts.acceptRoutes')"
        />
      </v-col>
    </v-row>
    <v-row v-if="optionStateDir">
      <v-col cols="12" sm="8">
        <v-text-field v-model="model.state_directory" :label="$t('types.ts.stateDir')" />
      </v-col>
    </v-row>
    <v-row v-if="optionAuth">
      <v-col cols="12" sm="8">
        <v-text-field
          v-model="model.auth_key"
          :type="showAuthKey ? 'text' : 'password'"
          :label="$t('types.ts.authKey')"
        >
          <template #append-inner>
            <v-btn
              type="button"
              :icon="showAuthKey ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
              variant="text"
              size="x-small"
              :aria-label="showAuthKey ? $t('ui.hidePassword') : $t('ui.showPassword')"
              :aria-pressed="showAuthKey"
              @click="showAuthKey = !showAuthKey"
            />
          </template>
        </v-text-field>
      </v-col>
    </v-row>
    <v-row v-if="optionCtrlUrl">
      <v-col cols="12" sm="8">
        <v-text-field v-model="model.control_url" :label="$t('types.ts.controlUrl')" />
      </v-col>
    </v-row>
    <v-row>
      <v-col v-if="optionHostname" cols="12" sm="6" md="4">
        <v-text-field v-model="model.hostname" :label="$t('types.ts.hostname')" />
      </v-col>
      <v-col v-if="optionUdpTimeout" cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="udpTimeout"
          type="number"
          min="1"
          :suffix="$t('date.s')"
          :label="$t('types.ts.udpTimeout')"
        />
      </v-col>
    </v-row>
    <v-row v-if="optionExitNode">
      <v-col cols="12" sm="6" md="4">
        <v-text-field v-model="model.exit_node" :label="$t('types.ts.exitNode')" />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-switch
          v-model="model.exit_node_allow_lan_access"
          color="primary"
          :label="$t('types.ts.allowLanAccess')"
        />
      </v-col>
    </v-row>
    <v-row v-if="optionRelay">
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="model.relay_server_port"
          type="number"
          min="0"
          :label="$t('types.ts.relayServerPort')"
          hide-details
        />
      </v-col>
      <v-col cols="12" sm="8">
        <v-text-field
          v-model="relayEndpoints"
          :label="$t('types.ts.relayEndpoints') + ' ' + $t('commaSeparated')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row v-if="optionSysIf">
      <v-col cols="12" sm="6" md="4">
        <v-switch
          v-model="model.system_interface"
          color="primary"
          :label="$t('types.ts.systemInterface')"
        />
      </v-col>
      <v-col v-if="model.system_interface" cols="12" sm="6" md="4">
        <v-text-field
          v-model="model.system_interface_name"
          :label="$t('types.ts.sysIfName')"
          hide-details
        />
      </v-col>
      <v-col v-if="model.system_interface" cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="model.system_interface_mtu"
          type="number"
          min="0"
          :label="$t('types.ts.sysIfMtu')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row v-if="optionAdvRoutes">
      <v-col cols="12" sm="8">
        <v-text-field
          v-model="advertiseRoutes"
          :label="$t('types.ts.advRoutes') + ' ' + $t('commaSeparated')"
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-switch
          v-model="model.advertise_exit_node"
          color="primary"
          :label="$t('types.ts.advExitNode')"
        />
      </v-col>
    </v-row>
    <v-card-actions>
      <v-spacer />
      <v-menu v-model="menu" :close-on-content-click="false" location="start">
        <template #activator="{ props: activatorProps }">
          <v-btn type="button" v-bind="activatorProps" variant="tonal">
            {{ $t('types.ts.options') }}
          </v-btn>
        </template>
        <v-card>
          <v-list>
            <v-list-item>
              <v-switch
                v-model="optionStateDir"
                color="primary"
                :label="$t('types.ts.stateDir')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionAuth"
                color="primary"
                :label="$t('types.ts.authKey')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionCtrlUrl"
                color="primary"
                :label="$t('types.ts.controlUrl')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionHostname"
                color="primary"
                :label="$t('types.ts.hostname')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionExitNode"
                color="primary"
                :label="$t('types.ts.exitNode')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionRelay"
                color="primary"
                :label="$t('types.ts.relayServer')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionSysIf"
                color="primary"
                :label="$t('types.ts.systemInterface')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionAdvRoutes"
                color="primary"
                :label="$t('types.ts.advRoutes')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionUdpTimeout"
                color="primary"
                :label="$t('types.ts.udpTimeout')"
                hide-details
              />
            </v-list-item>
          </v-list>
        </v-card>
      </v-menu>
    </v-card-actions>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { type Endpoint, type Tailscale } from '@/types/endpoints'
import { formatDuration, parseDuration } from '../helpers'

const props = defineProps<{
  data?: Endpoint | Tailscale
}>()

const model = computed<Tailscale>(() => (props.data ?? {}) as Tailscale)
const menu = ref(false)
const showAuthKey = ref(false)

const optionStateDir = computed<boolean>({
  get() {
    return model.value.state_directory !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.state_directory = v ? '$HOME/.tailscale' : undefined
  },
})

const optionAuth = computed<boolean>({
  get() {
    return model.value.auth_key !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.auth_key = v ? '' : undefined
  },
})

const optionCtrlUrl = computed<boolean>({
  get() {
    return model.value.control_url !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.control_url = v ? 'https://controlplane.tailscale.com' : undefined
  },
})

const optionHostname = computed<boolean>({
  get() {
    return model.value.hostname !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.hostname = v ? 'localhost' : undefined
  },
})

const optionExitNode = computed<boolean>({
  get() {
    return model.value.exit_node !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    if (v) {
      model.value.exit_node = ''
    } else {
      delete model.value.exit_node
      delete model.value.exit_node_allow_lan_access
    }
  },
})

const optionAdvRoutes = computed<boolean>({
  get() {
    return model.value.advertise_routes !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    if (v) {
      model.value.advertise_routes = []
    } else {
      delete model.value.advertise_routes
      delete model.value.advertise_exit_node
    }
  },
})

const optionRelay = computed<boolean>({
  get() {
    return (
      model.value.relay_server_port !== undefined ||
      (model.value.relay_server_static_endpoints?.length ?? 0) > 0
    )
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    if (v) {
      model.value.relay_server_port = 0
      model.value.relay_server_static_endpoints = []
    } else {
      delete model.value.relay_server_port
      delete model.value.relay_server_static_endpoints
    }
  },
})

const optionSysIf = computed<boolean>({
  get() {
    return model.value.system_interface !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    if (v) {
      model.value.system_interface = false
    } else {
      delete model.value.system_interface
      delete model.value.system_interface_name
      delete model.value.system_interface_mtu
    }
  },
})

const optionUdpTimeout = computed<boolean>({
  get() {
    return model.value.udp_timeout !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.udp_timeout = v ? '30s' : undefined
  },
})

const udpTimeout = computed<number | ''>({
  get() {
    return parseDuration(model.value.udp_timeout, 's', '')
  },
  set(v: number | string) {
    if (!props.data) {
      return
    }
    model.value.udp_timeout = formatDuration(v, 's', 1) ?? '30s'
  },
})

const advertiseRoutes = computed<string>({
  get() {
    return model.value.advertise_routes?.join(',') ?? ''
  },
  set(v: string) {
    if (!props.data) {
      return
    }
    model.value.advertise_routes = v.length > 0 ? v.split(',') : []
  },
})

const relayEndpoints = computed<string>({
  get() {
    return model.value.relay_server_static_endpoints?.join(',') ?? ''
  },
  set(v: string) {
    if (!props.data) {
      return
    }
    model.value.relay_server_static_endpoints = v.length > 0 ? v.split(',') : []
  },
})
</script>
