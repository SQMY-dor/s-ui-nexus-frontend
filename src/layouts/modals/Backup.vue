<template>
  <v-dialog
    transition="dialog-bottom-transition"
    width="100%"
    max-width="520"
    :persistent="restoring"
  >
    <v-card class="sui-modal-card" :loading="restoring">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-database-sync-outline" size="18" />
          </v-avatar>
          <div class="text-subtitle-1 font-weight-semibold text-truncate">
            {{ $t('main.backup.title') }}
          </div>
        </div>
        <v-btn
          type="button"
          icon="mdi-close"
          variant="text"
          size="small"
          :disabled="restoring"
          :aria-label="$t('actions.close')"
          @click="closeModal"
        />
      </div>

      <v-divider />

      <div class="sui-modal-body">
        <div class="sui-section-header">
          <span>{{ $t('tools.backupRestore') }}</span>
        </div>

        <div class="sui-backup-panel mb-4">
          <v-row>
            <v-col cols="12" sm="6">
              <v-checkbox
                v-model="exclude"
                :label="$t('main.backup.exclStats')"
                value="stats"
                density="compact"
                hide-details
              />
            </v-col>
            <v-col cols="12" sm="6">
              <v-checkbox
                v-model="exclude"
                :label="$t('main.backup.exclChanges')"
                value="changes"
                density="compact"
                hide-details
              />
            </v-col>
          </v-row>

          <div class="d-flex flex-wrap ga-2 mt-3">
            <v-btn
              type="button"
              color="primary"
              variant="flat"
              prepend-icon="mdi-database-export-outline"
              @click="backup"
            >
              {{ $t('main.backup.backup') }}
            </v-btn>
            <v-btn
              type="button"
              color="warning"
              variant="tonal"
              prepend-icon="mdi-database-import-outline"
              :loading="restoring"
              :disabled="restoring"
              @click="restore"
            >
              {{ $t('main.backup.restore') }}
            </v-btn>
          </div>
        </div>

        <div class="sui-section-header">
          <span>{{ $t('objects.config') }}</span>
        </div>

        <div class="sui-backup-panel d-flex align-center justify-space-between flex-wrap ga-3">
          <div class="text-body-2 text-medium-emphasis">
            {{ $t('tools.generatedRuntimeJson') }}
          </div>
          <v-btn
            type="button"
            color="primary"
            variant="outlined"
            prepend-icon="mdi-code-json"
            @click="downloadConfig"
          >
            {{ $t('main.backup.sbConfig') }}
          </v-btn>
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn type="button" variant="text" :disabled="restoring" @click="closeModal">
          {{ $t('actions.close') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { HttpUtils } from '@/plugins/httputil'
import { resolveApiUrl } from './modalUtils'

interface ModalControl {
  visible: boolean
}

const props = withDefaults(
  defineProps<{
    control?: ModalControl | null
    visible?: boolean
  }>(),
  {
    control: null,
    visible: false,
  },
)

const exclude = ref<string[]>(['stats', 'changes'])
const restoring = ref(false)

function closeModal(): void {
  if (restoring.value) {
    return
  }
  if (props.control) {
    props.control.visible = false
  }
}

function backup(): void {
  const excludeOption =
    exclude.value.length > 0 ? '?exclude=' + encodeURIComponent(exclude.value.join(',')) : ''
  window.location.href = resolveApiUrl('api/getdb' + excludeOption, window.BASE_URL)
}

function downloadConfig(): void {
  window.location.href = resolveApiUrl('api/singbox-config', window.BASE_URL)
}

function restore(): void {
  if (restoring.value) {
    return
  }
  const fileInput = document.createElement('input')
  fileInput.type = 'file'
  fileInput.accept = '.db'

  fileInput.addEventListener(
    'change',
    async (event: Event) => {
      const inputElement = event.target as HTMLInputElement
      const dbFile = inputElement.files ? inputElement.files[0] : null
      if (!dbFile) {
        return
      }

      restoring.value = true
      try {
        const formData = new FormData()
        formData.append('db', dbFile)

        const uploadMsg = await HttpUtils.post('api/importdb', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        })

        if (uploadMsg.success) {
          if (props.control) {
            props.control.visible = false
          }
          await new Promise<void>((resolve) => setTimeout(resolve, 1000))
          location.reload()
        }
      } finally {
        restoring.value = false
      }
    },
    { once: true },
  )

  fileInput.click()
}

watch(
  () => props.visible,
  (v) => {
    if (v) {
      exclude.value = ['stats', 'changes']
    }
  },
)
</script>

<style scoped>
.sui-backup-panel {
  padding-block: 12px;
  padding-inline: 14px;
  border-radius: var(--sui-radius-md);
  border: 1px solid var(--sui-hairline);
  background-color: rgb(var(--v-theme-surface-light));
}
</style>
