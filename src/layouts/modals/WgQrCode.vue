<template>
  <v-dialog
    transition="dialog-bottom-transition"
    width="100%"
    max-width="520"
    :model-value="isOpen"
    @update:model-value="onDialogUpdate"
  >
    <v-card id="qrcode-modal" class="sui-modal-card" :loading="loading">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-qrcode" size="18" aria-hidden="true" />
          </v-avatar>
          <div class="text-subtitle-1 font-weight-semibold text-truncate">
            {{ $t('types.wg.qrTitle') }}
          </div>
        </div>
        <v-btn
          type="button"
          icon="mdi-close"
          variant="text"
          size="small"
          :aria-label="$t('actions.close')"
          @click="closeModal"
        />
      </div>

      <v-divider />

      <div class="sui-modal-body">
        <v-skeleton-loader v-if="loading" type="heading, image, text" />

        <v-alert
          v-else-if="wgLinks.length === 0"
          type="info"
          variant="tonal"
          density="compact"
          :text="$t('types.wg.noExportablePeers')"
        />

        <div v-else class="d-flex flex-column ga-4">
          <div
            v-for="(item, index) in wgLinks"
            :key="`${index}-${item.filename}`"
            class="sui-qr-item"
          >
            <template v-if="item.config.length > 0">
              <div class="sui-section-header">
                <span class="sui-mono text-truncate">{{ item.name }}</span>
                <div class="d-flex align-center ga-2 flex-shrink-0">
                  <v-btn
                    type="button"
                    size="small"
                    variant="tonal"
                    color="primary"
                    prepend-icon="mdi-content-copy"
                    @click="copyToClipboard(item.config)"
                  >
                    {{ $t('types.wg.copySecret') }}
                  </v-btn>
                  <v-btn
                    type="button"
                    size="small"
                    variant="outlined"
                    color="primary"
                    icon="mdi-download"
                    :aria-label="item.filename"
                    @click="download(item.config, item.filename)"
                  />
                </div>
              </div>

              <div class="d-flex justify-center my-2">
                <button
                  type="button"
                  class="sui-qr-frame sui-qr-btn"
                  :aria-label="$t('copyToClipboard')"
                  @click="copyToClipboard(item.config)"
                >
                  <QrcodeVue :value="item.config" :size="size" :margin="1" />
                </button>
              </div>

              <pre class="sui-mono sui-wg-config mt-3" dir="ltr">{{ item.config }}</pre>
            </template>
          </div>
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn type="button" variant="text" @click="closeModal">
          {{ $t('actions.close') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import QrcodeVue from 'qrcode.vue'
import { computed, ref, watch } from 'vue'
import { copyToClipboard } from '@/plugins/copy'
import { HttpUtils } from '@/plugins/httputil'
import { type Endpoint } from '@/types/endpoints'

interface Props {
  modelValue?: boolean
  visible?: boolean
  data?: Partial<Endpoint>
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  visible: false,
  data: () => ({}),
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  close: []
}>()

interface WgExportLink {
  name: string
  filename: string
  config: string
}

const wgData = ref<Partial<Endpoint>>({})
const wgLinks = ref<WgExportLink[]>([])
const loading = ref(false)
let loadSeq = 0

const isOpen = computed<boolean>(() => props.modelValue ?? props.visible)

const size = computed<number>(() => {
  if (typeof window === 'undefined') {
    return 240
  }
  if (window.innerWidth > 380) {
    return 240
  }
  if (window.innerWidth > 330) {
    return 220
  }
  return 200
})

const closeModal = (): void => {
  emit('update:modelValue', false)
  emit('close')
}

const onDialogUpdate = (value: boolean): void => {
  if (!value) {
    closeModal()
  } else {
    emit('update:modelValue', true)
  }
}

const load = async (): Promise<void> => {
  const seq = ++loadSeq
  wgData.value = props.data ?? {}
  wgLinks.value = []
  loading.value = true
  try {
    const peers = Array.isArray(wgData.value.peers) ? wgData.value.peers : []
    const legacyKeys = Array.isArray(wgData.value.ext?.keys) ? wgData.value.ext.keys : []
    for (let index = 0; index < peers.length; index++) {
      if (seq !== loadSeq || !isOpen.value) {
        return
      }
      const peer = peers[index]
      const hasLegacyKey = legacyKeys.some((key) => key.public_key === peer.public_key)
      if (
        peer.peer_key_mode === 'existing_peer' ||
        (!peer.client_private_key && !peer.client_private_key_set && !hasLegacyKey)
      ) {
        continue
      }
      const response = await HttpUtils.post<WgExportLink>('api/wireguardExport', {
        tag: wgData.value.tag,
        peerIndex: index,
      })
      if (seq !== loadSeq || !isOpen.value) {
        return
      }
      if (response.success && response.obj?.config) {
        wgLinks.value.push(response.obj)
      }
    }
  } finally {
    if (seq === loadSeq) {
      loading.value = false
    }
  }
}

const download = (text: string, filename: string): void => {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const element = document.createElement('a')
  element.setAttribute('href', url)
  element.setAttribute('download', filename || 'wireguard.conf')
  element.style.display = 'none'
  document.body.appendChild(element)
  try {
    element.click()
  } finally {
    document.body.removeChild(element)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

watch(isOpen, (open) => {
  if (open) {
    void load()
  } else {
    loadSeq++
    loading.value = false
    wgLinks.value = []
    wgData.value = {}
  }
})
</script>

<style scoped>
.sui-qr-item {
  padding: 14px;
  border-radius: var(--sui-radius-md);
  border: 1px solid var(--sui-hairline);
  background-color: rgb(var(--v-theme-surface-light));
}

.sui-qr-btn {
  cursor: pointer;
  transition:
    transform 140ms ease,
    box-shadow 140ms ease;
}

.sui-qr-btn:hover {
  transform: translateY(-1px);
  box-shadow: var(--sui-shadow-card);
}

.sui-qr-btn:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

.sui-wg-config {
  margin: 0;
  padding-block: 10px;
  padding-inline: 12px;
  border-radius: var(--sui-radius-sm);
  border: 1px solid var(--sui-hairline);
  background-color: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
  font-size: 0.75rem;
  line-height: 1.5;
  overflow-x: auto;
  max-block-size: 180px;
  white-space: pre;
}
</style>
