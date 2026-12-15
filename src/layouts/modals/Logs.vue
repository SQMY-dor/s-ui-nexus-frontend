<template>
  <v-dialog transition="dialog-bottom-transition" width="100%" max-width="1080">
    <v-card class="sui-modal-card" :loading="loading">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-text-box-search-outline" size="18" />
          </v-avatar>
          <div class="d-flex align-center ga-2 min-w-0">
            <div class="text-subtitle-1 font-weight-semibold text-truncate">
              {{ $t('basic.log.title') }}
            </div>
            <v-chip
              v-if="lines.length > 0"
              size="small"
              color="primary"
              variant="tonal"
              class="sui-num"
            >
              {{ lines.length }}
            </v-chip>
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

      <div class="sui-modal-body log-dialog-content">
        <v-row align="center" class="mb-3">
          <v-col cols="12" sm="5" md="4">
            <v-select
              v-model="logLevel"
              hide-details
              :label="$t('basic.log.level')"
              :items="logLevels"
              @update:model-value="loadData"
            />
          </v-col>
          <v-col cols="8" sm="5" md="4">
            <v-select
              v-model.number="logCount"
              hide-details
              :label="$t('count')"
              :items="[10, 20, 30, 50, 100]"
              @update:model-value="loadData"
            />
          </v-col>
          <v-col cols="4" sm="2" md="4" class="d-flex justify-end">
            <v-btn
              type="button"
              icon="mdi-refresh"
              variant="tonal"
              size="small"
              :loading="loading"
              :aria-label="$t('actions.update')"
              @click="loadData"
            />
          </v-col>
        </v-row>

        <div class="sui-logs-wrap sui-mono" dir="ltr">
          <LogLines :lines="lines" />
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
import { ref, watch } from 'vue'
import LogLines from '@/components/LogLines.vue'
import { HttpUtils } from '@/plugins/httputil'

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

const loading = ref(false)
const requestSeq = ref(0)
const lines = ref<string[]>([])
const logLevel = ref('info')
const logCount = ref(10)

const logLevels = [
  { title: 'DEBUG', value: 'debug' },
  { title: 'INFO', value: 'info' },
  { title: 'WARNING', value: 'warning' },
  { title: 'ERROR', value: 'error' },
]

function closeModal(): void {
  requestSeq.value++
  if (props.control) {
    props.control.visible = false
  }
}

async function loadData(): Promise<void> {
  const seq = ++requestSeq.value
  loading.value = true
  try {
    const data = await HttpUtils.get<unknown[]>('api/logs', {
      c: logCount.value,
      l: logLevel.value,
    })
    if (seq !== requestSeq.value || !props.visible) {
      return
    }
    if (data.success) {
      lines.value = Array.isArray(data.obj) ? data.obj.map(String) : []
    }
  } finally {
    if (seq === requestSeq.value) {
      loading.value = false
    }
  }
}

watch(
  () => props.visible,
  (v) => {
    requestSeq.value++
    loading.value = false
    lines.value = []
    logLevel.value = 'info'
    logCount.value = 10
    if (v) {
      void loadData()
    }
  },
)
</script>

<style scoped>
.log-dialog-content {
  min-width: 0;
}

.sui-logs-wrap {
  min-width: 0;
}
</style>
