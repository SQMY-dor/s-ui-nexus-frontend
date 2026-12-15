<template>
  <v-dialog
    transition="dialog-bottom-transition"
    width="100%"
    max-width="800"
    :model-value="isOpen"
    @update:model-value="onDialogUpdate"
  >
    <v-card class="sui-modal-card" :loading="loading">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-key-chain" size="18" aria-hidden="true" />
          </v-avatar>
          <div class="d-flex align-center ga-2 min-w-0">
            <div class="text-subtitle-1 font-weight-semibold text-truncate">
              {{ $t('admin.api.title') }}
            </div>
            <v-chip
              v-if="tokens.length > 0"
              size="small"
              color="primary"
              variant="tonal"
              class="sui-num"
            >
              {{ tokens.length }}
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

      <div class="sui-modal-body">
        <v-alert
          v-if="newToken.token.length > 0"
          type="success"
          variant="tonal"
          density="compact"
          class="mb-4"
        >
          <div class="text-body-2 mb-2">{{ $t('admin.api.msg') }}</div>
          <div class="sui-token-box">
            <code class="sui-mono sui-token-value" dir="ltr">{{ newToken.token }}</code>
            <v-btn
              type="button"
              color="primary"
              variant="flat"
              size="small"
              prepend-icon="mdi-content-copy"
              class="flex-shrink-0"
              @click="copyToClipboard(newToken.token)"
            >
              {{ $t('copyToClipboard') }}
            </v-btn>
          </div>
        </v-alert>

        <div class="sui-table-wrap sui-tokens-table">
          <v-table density="compact">
            <thead>
              <tr>
                <th>#</th>
                <th>{{ $t('admin.api.token') }}</th>
                <th>{{ $t('client.desc') }}</th>
                <th>{{ $t('date.expiry') }}</th>
                <th class="text-end">{{ $t('actions.del') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!loading && tokens.length === 0">
                <td colspan="5" class="text-center text-medium-emphasis py-6">
                  {{ $t('noData') }}
                </td>
              </tr>
              <tr v-for="(token, index) of tokens" :key="token.id">
                <td class="sui-num text-medium-emphasis">{{ token.id }}</td>
                <td class="sui-mono text-caption" dir="ltr">{{ token.token }}</td>
                <td>{{ token.desc || '-' }}</td>
                <td class="sui-num text-caption" dir="ltr">{{ dateFormatted(token.expiry) }}</td>
                <td class="text-end">
                  <v-menu
                    v-model="delOverlay[index]"
                    :close-on-content-click="false"
                    location="top end"
                  >
                    <template #activator="{ props: menuProps }">
                      <v-btn
                        type="button"
                        icon="mdi-delete-outline"
                        variant="text"
                        color="error"
                        size="small"
                        v-bind="menuProps"
                        :aria-label="$t('actions.del')"
                      />
                    </template>
                    <v-card min-width="240" rounded="lg">
                      <div class="sui-modal-header py-3 px-4">
                        <span class="text-subtitle-2 font-weight-semibold">
                          {{ $t('actions.del') }}
                        </span>
                      </div>
                      <v-divider />
                      <div class="px-4 py-3 text-body-2">{{ $t('confirm') }}</div>
                      <v-divider />
                      <div class="sui-modal-actions py-2 px-3">
                        <v-btn
                          type="button"
                          variant="text"
                          size="small"
                          :disabled="loading"
                          @click="delOverlay[index] = false"
                        >
                          {{ $t('no') }}
                        </v-btn>
                        <v-btn
                          type="button"
                          color="error"
                          variant="flat"
                          size="small"
                          :loading="loading"
                          :disabled="loading"
                          @click="deleteToken(token.id)"
                        >
                          {{ $t('yes') }}
                        </v-btn>
                      </div>
                    </v-card>
                  </v-menu>
                </td>
              </tr>
            </tbody>
          </v-table>
        </div>

        <v-dialog v-model="showNewToken" width="100%" max-width="420">
          <v-card class="sui-modal-card">
            <div class="sui-modal-header">
              <div class="d-flex align-center ga-3 min-w-0">
                <v-avatar
                  color="primary"
                  variant="tonal"
                  size="32"
                  rounded="md"
                  class="flex-shrink-0"
                >
                  <v-icon icon="mdi-key-plus" size="18" aria-hidden="true" />
                </v-avatar>
                <div class="text-subtitle-1 font-weight-semibold text-truncate">
                  {{ $t('actions.add') }} {{ $t('admin.api.token') }}
                </div>
              </div>
              <v-btn
                type="button"
                icon="mdi-close"
                variant="text"
                size="small"
                :aria-label="$t('actions.close')"
                @click="showNewToken = false"
              />
            </div>

            <v-divider />

            <div class="sui-modal-body">
              <v-row>
                <v-col cols="12">
                  <v-text-field v-model="newToken.desc" :label="$t('client.desc')" hide-details />
                </v-col>
                <v-col cols="12">
                  <v-text-field
                    v-model.number="newToken.expiry"
                    :label="$t('date.expiry')"
                    min="0"
                    type="number"
                    :suffix="$t('date.d')"
                    hide-details
                  />
                </v-col>
              </v-row>
            </div>

            <v-divider />

            <div class="sui-modal-actions">
              <v-btn type="button" variant="text" :disabled="loading" @click="showNewToken = false">
                {{ $t('actions.close') }}
              </v-btn>
              <v-btn
                type="button"
                color="primary"
                variant="flat"
                :loading="loading"
                :disabled="loading"
                @click="addToken"
              >
                {{ $t('actions.add') }}
              </v-btn>
            </div>
          </v-card>
        </v-dialog>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn
          type="button"
          color="primary"
          variant="tonal"
          prepend-icon="mdi-plus"
          @click="showAddToken"
        >
          {{ $t('actions.add') }}
        </v-btn>
        <v-spacer />
        <v-btn type="button" variant="text" @click="closeModal">
          {{ $t('actions.close') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { i18n } from '@/locales'
import { copyToClipboard } from '@/plugins/copy'
import { HttpUtils } from '@/plugins/httputil'

interface Props {
  modelValue?: boolean
  visible?: boolean
  user?: unknown
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  visible: false,
  user: undefined,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  close: []
}>()

interface ApiToken {
  id: number
  token: string
  desc: string
  expiry: number
}

interface NewTokenForm {
  desc: string
  token: string
  expiry: number
}

const loading = ref(false)
let loadSeq = 0
const tokens = ref<ApiToken[]>([])
const showNewToken = ref(false)
const newToken = ref<NewTokenForm>({
  desc: '',
  token: '',
  expiry: 0,
})
const delOverlay = ref<boolean[]>([])

const isOpen = computed<boolean>(() => props.modelValue ?? props.visible)

const locale = computed<string>(() => {
  const l = String(i18n.global.locale.value)
  switch (l) {
    case 'zhHans':
      return 'zh-cn'
    case 'zhHant':
      return 'zh-tw'
    default:
      return l
  }
})

const loadData = async (): Promise<void> => {
  const seq = ++loadSeq
  loading.value = true
  try {
    const data = await HttpUtils.get<ApiToken[]>('api/tokens')
    if (seq !== loadSeq || !isOpen.value) {
      return
    }
    if (data.success) {
      tokens.value = Array.isArray(data.obj) ? data.obj : []
      delOverlay.value = new Array<boolean>(tokens.value.length).fill(false)
    }
  } finally {
    if (seq === loadSeq) {
      loading.value = false
    }
  }
}

const resetNewToken = (): void => {
  newToken.value = {
    desc: '',
    token: '',
    expiry: 30,
  }
}

const showAddToken = (): void => {
  resetNewToken()
  showNewToken.value = true
}

const addToken = async (): Promise<void> => {
  if (loading.value) {
    return
  }
  loading.value = true
  try {
    const rawExpiry = Number(newToken.value.expiry)
    const expiry = Number.isFinite(rawExpiry) && rawExpiry > 0 ? Math.floor(rawExpiry) : 0
    newToken.value.expiry = expiry
    const response = await HttpUtils.post<string>('api/addToken', {
      desc: newToken.value.desc,
      expiry,
    })
    if (response.success) {
      newToken.value.token = String(response.obj ?? '')
      showNewToken.value = false
      await loadData()
    }
  } finally {
    loading.value = false
  }
}

const deleteToken = async (id: number): Promise<void> => {
  if (loading.value) {
    return
  }
  delOverlay.value = delOverlay.value.map(() => false)
  loading.value = true
  try {
    const response = await HttpUtils.post('api/deleteToken', { id })
    if (response.success) {
      await loadData()
    }
  } finally {
    loading.value = false
  }
}

const dateFormatted = (expiry: number): string => {
  if (!expiry || !Number.isFinite(expiry)) {
    return i18n.global.t('unlimited')
  }
  const date = new Date(expiry * 1000)
  return date.toLocaleString(locale.value, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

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

watch(isOpen, (open) => {
  if (open) {
    showNewToken.value = false
    resetNewToken()
    void loadData()
  } else {
    loadSeq++
    loading.value = false
    showNewToken.value = false
    resetNewToken()
  }
})
</script>

<style scoped>
.sui-token-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding-block: 10px;
  padding-inline: 12px;
  border-radius: var(--sui-radius-sm);
  border: 1px solid var(--sui-hairline);
  background-color: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
}

.sui-token-value {
  flex: 1 1 200px;
  min-inline-size: 0;
  overflow-wrap: anywhere;
  font-size: 0.8125rem;
}

.sui-tokens-table {
  border: 1px solid var(--sui-hairline);
  border-radius: var(--sui-radius-md);
}
</style>
