<!-- Ported from shenaba/2s-ui (GPL-3.0), adapted for s-ui-nexus. -->
<template>
  <v-dialog
    transition="dialog-bottom-transition"
    width="100%"
    max-width="600"
    :persistent="busy"
    :model-value="visible"
    @update:model-value="handleDialogUpdate"
  >
    <v-card class="sui-modal-card" :loading="busy">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-certificate-outline" size="18" />
          </v-avatar>
          <div class="text-subtitle-1 font-weight-semibold text-truncate">
            {{ $t('cert.applyTitle', { domain: cert?.domain ?? '' }) }}
          </div>
        </div>
        <v-btn
          type="button"
          icon="mdi-close"
          variant="text"
          size="small"
          :disabled="busy"
          :aria-label="$t('actions.close')"
          @click="emit('close')"
        />
      </div>

      <v-divider />

      <div class="sui-modal-body">
        <p class="text-body-2 text-medium-emphasis mb-4">
          {{ $t('cert.applyHint') }}
        </p>

        <div class="sui-section-header">
          <span>{{ $t('cert.usedBy') }}</span>
        </div>

        <v-row class="mb-2">
          <v-col cols="12" sm="6">
            <div class="sui-option-box">
              <v-checkbox
                v-model="targets"
                value="web"
                :label="$t('cert.targetWeb')"
                :hint="$t('cert.currentDomain', { domain: settings.webDomain || '-' })"
                persistent-hint
                density="compact"
                :disabled="Boolean(result)"
              />
            </div>
          </v-col>
          <v-col cols="12" sm="6">
            <div class="sui-option-box">
              <v-checkbox
                v-model="targets"
                value="sub"
                :label="$t('cert.targetSub')"
                :hint="$t('cert.currentDomain', { domain: settings.subDomain || '-' })"
                persistent-hint
                density="compact"
                :disabled="Boolean(result)"
              />
            </div>
          </v-col>
        </v-row>

        <v-row class="mt-1">
          <v-col cols="12" sm="6">
            <v-switch
              v-model="setDomain"
              color="primary"
              :label="$t('cert.setDomain')"
              :disabled="isWildcard || Boolean(result)"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6">
            <v-switch
              v-model="force"
              color="warning"
              :label="$t('cert.forceApply')"
              :disabled="Boolean(result)"
              hide-details
            />
          </v-col>
        </v-row>

        <v-alert v-if="setDomain" type="warning" variant="tonal" density="compact" class="mt-3">
          {{ $t('cert.setDomainHint', { domain: cert?.domain ?? '' }) }}
        </v-alert>
        <v-alert
          v-if="mismatch.length > 0 && !setDomain"
          type="warning"
          variant="tonal"
          density="compact"
          class="mt-3"
        >
          {{ $t('cert.mismatchHint', { names: mismatch.join(', ') }) }}
        </v-alert>

        <template v-if="result">
          <v-alert type="success" variant="tonal" density="compact" class="mt-4">
            <div v-if="(result.hotReloaded ?? []).length > 0">
              {{ $t('cert.hotReloaded', { targets: targetNames(result.hotReloaded) }) }}
            </div>
            <div v-if="(result.restartRequired ?? []).length > 0">
              {{ $t('cert.restartRequired', { targets: targetNames(result.restartRequired) }) }}
            </div>
            <div
              v-if="
                (result.hotReloaded ?? []).length === 0 &&
                (result.restartRequired ?? []).length === 0
              "
            >
              {{ $t('cert.applied') }}
            </div>
          </v-alert>
          <v-alert
            v-for="w in result.warnings ?? []"
            :key="w"
            type="warning"
            variant="tonal"
            density="compact"
            class="mt-2 sui-wrap-anywhere"
          >
            {{ w }}
          </v-alert>
        </template>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn type="button" variant="text" :disabled="busy" @click="emit('close')">
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn
          v-if="!result"
          type="button"
          color="primary"
          variant="flat"
          :loading="busy"
          :disabled="busy || targets.length === 0"
          @click="apply"
        >
          {{ $t('cert.apply') }}
        </v-btn>
        <v-btn
          v-else-if="(result.restartRequired ?? []).length > 0"
          type="button"
          color="warning"
          variant="flat"
          prepend-icon="mdi-restart"
          @click="emit('restart', result)"
        >
          {{ $t('actions.restartApp') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { i18n } from '@/locales'
import {
  domainCovers,
  formBool,
  targetsField,
  type ApplyResult,
  type CertInfo,
  type CertTarget,
} from '@/plugins/certs'
import { HttpUtils } from '@/plugins/httputil'

const props = defineProps<{
  visible: boolean
  cert: CertInfo | null
  settings: Record<string, string>
}>()

const emit = defineEmits<{
  close: []
  applied: [result: ApplyResult]
  restart: [result: ApplyResult]
}>()

const targets = ref<CertTarget[]>(['web'])
const setDomain = ref(false)
const force = ref(false)
const busy = ref(false)
const result = ref<ApplyResult | null>(null)
let applySeq = 0

const isWildcard = computed(() => (props.cert?.domain ?? '').startsWith('*.'))

const targetNames = (list: string[] | null): string =>
  (list ?? [])
    .map((t) => i18n.global.t(t === 'sub' ? 'cert.targetSub' : 'cert.targetWeb'))
    .join(', ')

// Configured domains this certificate would not cover (the server refuses
// those unless force is set).
const mismatch = computed((): string[] => {
  const d = props.cert?.domain ?? ''
  const out: string[] = []
  for (const t of targets.value) {
    const current = t === 'web' ? props.settings.webDomain : props.settings.subDomain
    if (current && !domainCovers(d, current)) {
      out.push(current)
    }
  }
  return out
})

function handleDialogUpdate(open: boolean): void {
  if (!open && !busy.value) {
    emit('close')
  }
}

watch(
  () => props.visible,
  (v) => {
    applySeq++
    if (!v) {
      busy.value = false
      return
    }
    result.value = null
    force.value = false
    const used = props.cert?.usedBy ?? []
    targets.value = used.length > 0 ? [...used] : ['web']
    // Suggest pointing the panel at this domain when nothing is configured yet.
    setDomain.value =
      !isWildcard.value && !props.settings.webDomain && targets.value.includes('web')
  },
)

const apply = async (): Promise<void> => {
  if (!props.cert || busy.value || targets.value.length === 0) {
    return
  }
  const seq = ++applySeq
  busy.value = true
  try {
    const msg = await HttpUtils.post<ApplyResult>('api/applyCert', {
      domain: props.cert.domain,
      targets: targetsField(targets.value),
      setDomain: formBool(setDomain.value),
      force: formBool(force.value),
    })
    if (seq !== applySeq || !props.visible) {
      return
    }
    if (msg.success && msg.obj) {
      result.value = msg.obj
      emit('applied', result.value)
    }
  } finally {
    if (seq === applySeq) {
      busy.value = false
    }
  }
}
</script>

<style scoped>
.sui-option-box {
  padding-block: 10px;
  padding-inline: 12px;
  border-radius: var(--sui-radius-md);
  border: 1px solid var(--sui-hairline);
  background-color: rgb(var(--v-theme-surface-light));
}

.sui-wrap-anywhere {
  overflow-wrap: anywhere;
}
</style>
