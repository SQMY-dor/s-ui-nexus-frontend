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
            <v-icon icon="mdi-file-certificate-outline" size="18" />
          </v-avatar>
          <div class="text-subtitle-1 font-weight-semibold text-truncate">
            {{ editing ? $t('cert.editPaths') : $t('cert.register') }}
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
          {{ $t('cert.registerHint') }}
        </p>

        <v-row>
          <v-col cols="12">
            <v-text-field
              v-model="form.domain"
              dir="ltr"
              class="sui-mono"
              :label="$t('cert.domain')"
              placeholder="cf.example.com"
              :disabled="editing"
              :error-messages="form.domain && !domainOk ? $t('cert.err.domain') : ''"
            />
          </v-col>
          <v-col cols="12">
            <v-text-field
              v-model="form.certFile"
              dir="ltr"
              class="sui-mono"
              :label="$t('setting.sslCert')"
              placeholder="/etc/ssl/example/fullchain.pem"
              :error-messages="form.certFile && !certOk ? $t('cert.err.absPath') : ''"
            />
          </v-col>
          <v-col cols="12">
            <v-text-field
              v-model="form.keyFile"
              dir="ltr"
              class="sui-mono"
              :label="$t('setting.sslKey')"
              placeholder="/etc/ssl/example/privkey.pem"
              :error-messages="form.keyFile && !keyOk ? $t('cert.err.absPath') : ''"
            />
          </v-col>
        </v-row>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn type="button" variant="text" :disabled="busy" @click="emit('close')">
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn
          type="button"
          color="primary"
          variant="flat"
          :loading="busy"
          :disabled="busy || !domainOk || !certOk || !keyOk"
          @click="save"
        >
          {{ $t('actions.save') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { push } from 'notivue'
import { computed, ref, watch } from 'vue'
import { i18n } from '@/locales'
import { isAbsolutePath, isValidCertDomain, type CertInfo } from '@/plugins/certs'
import { HttpUtils } from '@/plugins/httputil'

const props = withDefaults(
  defineProps<{
    visible: boolean
    cert?: CertInfo | null
  }>(),
  {
    cert: null,
  },
)

const emit = defineEmits<{
  close: []
  saved: []
}>()

const form = ref({ domain: '', certFile: '', keyFile: '' })
const busy = ref(false)
const editing = computed(() => Boolean(props.cert))

const domainOk = computed(() => isValidCertDomain(form.value.domain.trim().toLowerCase()))
const certOk = computed(() => isAbsolutePath(form.value.certFile))
const keyOk = computed(() => isAbsolutePath(form.value.keyFile))

function handleDialogUpdate(open: boolean): void {
  if (!open && !busy.value) {
    emit('close')
  }
}

watch(
  () => props.visible,
  (v) => {
    if (v) {
      form.value = props.cert
        ? { domain: props.cert.domain, certFile: props.cert.certFile, keyFile: props.cert.keyFile }
        : { domain: '', certFile: '', keyFile: '' }
    }
  },
)

const save = async (): Promise<void> => {
  if (busy.value || !domainOk.value || !certOk.value || !keyOk.value) {
    return
  }
  busy.value = true
  try {
    const msg = await HttpUtils.post('api/saveManualCert', {
      domain: form.value.domain.trim().toLowerCase(),
      certFile: form.value.certFile.trim(),
      keyFile: form.value.keyFile.trim(),
    })
    if (msg.success) {
      push.success({
        title: i18n.global.t('success'),
        duration: 5000,
        message: i18n.global.t('cert.registered'),
      })
      emit('saved')
      emit('close')
    }
  } finally {
    busy.value = false
  }
}
</script>
