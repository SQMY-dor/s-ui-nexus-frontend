<template>
  <v-card subtitle="ECH" class="sui-tls-subcard">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-switch v-model="enabled" color="primary" :label="$t('enable')" hide-details />
      </v-col>
    </v-row>
    <template v-if="enabled && ech">
      <v-row>
        <v-col cols="auto">
          <v-btn-toggle
            v-model="useEchPath"
            class="rounded-xl"
            density="compact"
            variant="outlined"
            mandatory
          >
            <v-btn type="button" @click="selectEchPath">{{ $t('tls.usePath') }}</v-btn>
            <v-btn type="button" @click="selectEchText">{{ $t('tls.useText') }}</v-btn>
          </v-btn-toggle>
        </v-col>
        <v-spacer />
        <v-col cols="auto">
          <v-btn
            type="button"
            variant="tonal"
            density="compact"
            icon
            :aria-label="$t('actions.generate')"
            :loading="loading"
            @click="genDialog = true"
          >
            <v-icon icon="mdi-key-star" />
            <v-tooltip activator="parent" location="top">
              {{ $t('actions.generate') }}
            </v-tooltip>
          </v-btn>
        </v-col>
      </v-row>
      <v-row v-if="useEchPath === 0">
        <v-col cols="12">
          <v-text-field v-model="ech.key_path" :label="$t('tls.keyPath')" hide-details />
        </v-col>
      </v-row>
      <v-row v-else>
        <v-col cols="12">
          <v-textarea v-model="echKeyText" :label="$t('tls.key')" hide-details />
        </v-col>
      </v-row>
      <v-row>
        <v-col v-if="oTls?.ech" cols="12" sm="6">
          <v-text-field
            v-model="oTls.ech.query_server_name"
            :label="$t('tls.queryServerName')"
            :disabled="queryLocked"
            :hint="hasConfig ? $t('tls.echQueryDisabled') : ''"
            :persistent-hint="hasConfig"
            :hide-details="!hasConfig"
            placeholder="ech.example.com"
          />
        </v-col>
      </v-row>
      <v-row>
        <v-col cols="12">
          <v-textarea v-model="echConfigText" :label="$t('tls.cert')" hide-details />
        </v-col>
      </v-row>
    </template>
    <v-dialog v-model="genDialog" max-width="520">
      <v-card :title="$t('tls.echPublicName')">
        <v-divider />
        <v-card-text>
          <p class="mb-3">{{ $t('tls.echPublicNameAbout') }}</p>
          <p class="mb-4 text-medium-emphasis">{{ $t('tls.echQueryAbout') }}</p>
          <v-text-field
            v-model="publicName"
            :label="$t('tls.echPublicName')"
            placeholder="public.example.com"
            dir="ltr"
            hide-details
            autofocus
            @keydown.enter="onPublicNameEnter"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn type="button" color="primary" variant="outlined" @click="genDialog = false">
            {{ $t('actions.close') }}
          </v-btn>
          <v-btn
            type="button"
            color="primary"
            variant="tonal"
            :loading="loading"
            :disabled="publicName.trim() === ''"
            @click="genECH"
          >
            {{ $t('actions.generate') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { push } from 'notivue'
import { i18n } from '@/locales'
import { asLines, echHasConfig, echQueryLocked, splitEchPems } from '@/plugins/ech'
import { HttpUtils } from '@/plugins/httputil'
import {
  type ech as EchConfig,
  type iTls as InboundTls,
  type oTls as OutboundTls,
} from '@/types/tls'

const props = defineProps<{
  iTls?: InboundTls
  oTls?: OutboundTls
}>()

const useEchPath = ref<number>(props.iTls?.ech?.key ? 1 : 0)
const loading = ref(false)
// The public name is the cleartext outer SNI baked into the generated
// config: asked for on generate (it used to be the inbound's own
// server_name, which put the name ECH hides in the clear). sing-box keeps
// no field for it. Upstream s-ui-frontend 3235da1 via shenaba/2s-ui.
const genDialog = ref(false)
const publicName = ref('')

watch(
  () => props.iTls,
  (next) => {
    useEchPath.value = next?.ech?.key ? 1 : 0
  },
)

const ech = computed<EchConfig | undefined>(() => props.iTls?.ech)

const enabled = computed<boolean>({
  get: () => ech.value?.enabled ?? false,
  set: (v: boolean) => {
    if (props.iTls) {
      props.iTls.ech = v ? { enabled: true } : undefined
    }
    if (props.oTls) {
      props.oTls.ech = v ? { enabled: true } : undefined
    }
  },
})

const selectEchPath = (): void => {
  if (ech.value) {
    delete ech.value.key
  }
}

const selectEchText = (): void => {
  if (ech.value) {
    delete ech.value.key_path
  }
}

// A key or config stored as one string (sing-box Listable) is read as
// lines instead of breaking the drawer.
const echKeyText = computed<string>({
  get: () => asLines(ech.value?.key).join('\n'),
  set: (newValue: string) => {
    if (!ech.value) {
      return
    }
    ech.value.key = newValue.trim().length > 0 ? newValue.split('\n') : undefined
  },
})

const echConfigText = computed<string>({
  get: () => asLines(props.oTls?.ech?.config).join('\n'),
  set: (newValue: string) => {
    if (!props.oTls) {
      return
    }
    if (!props.oTls.ech) {
      props.oTls.ech = { enabled: true }
    }
    props.oTls.ech.config = newValue.trim().length > 0 ? newValue.split('\n') : undefined
  },
})

// A client with a config uses it and never looks one up, so the query
// name only matters while the config is empty.
const hasConfig = computed<boolean>(() => echHasConfig(props.oTls?.ech?.config))

// Locked only while it is empty next to a config: one already set stays
// editable so it can be cleared.
const queryLocked = computed<boolean>(() => echQueryLocked(props.oTls?.ech))

const genECH = async (): Promise<void> => {
  const name = publicName.value.trim()
  if (name === '' || loading.value) {
    return
  }
  loading.value = true
  try {
    const msg = await HttpUtils.get<unknown>('api/keypairs', {
      k: 'ech',
      o: name,
    })
    if (!msg.success) {
      if (!msg.msg) {
        push.error({
          message: i18n.global.t('failed') + (msg.obj ? ': ' + String(msg.obj) : ''),
        })
      }
      return
    }
    if (props.iTls?.ech) {
      const lines = Array.isArray(msg.obj)
        ? msg.obj.filter((line): line is string => typeof line === 'string')
        : []
      if (lines.length > 0) {
        if (props.oTls && !props.oTls.ech) {
          props.oTls.ech = { enabled: true }
        }
        genDialog.value = false
        props.iTls.ech.key_path = undefined
        useEchPath.value = 1
        const { config, key } = splitEchPems(lines)
        props.iTls.ech.key = key.length > 0 ? key : undefined
        if (props.oTls?.ech) {
          props.oTls.ech.config = config.length > 0 ? config : undefined
          // Has no effect next to the config just written
          delete props.oTls.ech.query_server_name
        }
      } else {
        push.error({
          message: i18n.global.t('failed') + (msg.obj ? ': ' + String(msg.obj) : ''),
        })
      }
    }
  } finally {
    loading.value = false
  }
}

const onPublicNameEnter = (e: KeyboardEvent): void => {
  // Enter that confirms an IME composition is not a request to generate.
  if (e.isComposing || e.keyCode === 229) {
    return
  }
  void genECH()
}
</script>

<style scoped>
.sui-tls-subcard {
  background-color: inherit;
}
</style>
