<template>
  <v-dialog transition="dialog-bottom-transition" width="100%" max-width="460">
    <v-card class="sui-modal-card">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-shield-account-outline" size="18" />
          </v-avatar>
          <div class="min-w-0">
            <div class="text-subtitle-1 font-weight-semibold text-truncate">
              {{ $t('admin.changeCred') }}
            </div>
            <div
              v-if="user?.username"
              class="text-caption text-medium-emphasis sui-mono text-truncate"
            >
              {{ user.username }}
            </div>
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
        <v-row>
          <v-col cols="12">
            <v-text-field
              v-model="newData.oldPass"
              :label="$t('admin.oldPass')"
              :rules="passwordRules"
              :type="showOldPass ? 'text' : 'password'"
              autocomplete="current-password"
              required
            >
              <template #append-inner>
                <v-btn
                  type="button"
                  :icon="showOldPass ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                  variant="text"
                  width="28"
                  height="28"
                  :aria-label="showOldPass ? $t('ui.hidePassword') : $t('ui.showPassword')"
                  @click="showOldPass = !showOldPass"
                />
              </template>
            </v-text-field>
          </v-col>
          <v-col cols="12">
            <v-text-field
              v-model="newData.newUsername"
              :label="$t('admin.newUname')"
              :rules="usernameRules"
              autocomplete="username"
              required
            />
          </v-col>
          <v-col cols="12">
            <v-text-field
              v-model="newData.newPass"
              :label="$t('admin.newPass')"
              :rules="passwordRules"
              :type="showNewPass ? 'text' : 'password'"
              autocomplete="new-password"
              required
            >
              <template #append-inner>
                <v-btn
                  type="button"
                  :icon="showNewPass ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                  variant="text"
                  width="28"
                  height="28"
                  :aria-label="showNewPass ? $t('ui.hidePassword') : $t('ui.showPassword')"
                  @click="showNewPass = !showNewPass"
                />
              </template>
            </v-text-field>
          </v-col>
        </v-row>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn type="button" variant="text" @click="closeModal">
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn
          type="button"
          color="primary"
          variant="flat"
          :disabled="!newData.oldPass || !newData.newUsername.trim() || !newData.newPass"
          @click="saveChanges"
        >
          {{ $t('actions.save') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { i18n } from '@/locales'

interface AdminUser {
  id?: number
  username?: string
}

interface AdminCredentialPayload {
  id: number
  oldPass: string
  newUsername: string
  newPass: string
}

const props = withDefaults(
  defineProps<{
    visible?: boolean
    user?: AdminUser | null
  }>(),
  {
    visible: false,
    user: null,
  },
)

const emit = defineEmits<{
  close: []
  save: [payload: AdminCredentialPayload]
}>()

const showOldPass = ref(false)
const showNewPass = ref(false)
const newData = ref<AdminCredentialPayload>({
  id: 0,
  oldPass: '',
  newUsername: '',
  newPass: '',
})

const usernameRules = [
  (value: string): boolean | string => {
    if (value?.length > 0) {
      return true
    }
    return i18n.global.t('login.unRules')
  },
]

const passwordRules = [
  (value: string): boolean | string => {
    if (value?.length > 0) {
      return true
    }
    return i18n.global.t('login.pwRules')
  },
]

function resetData(): void {
  showOldPass.value = false
  showNewPass.value = false
  newData.value = {
    id: props.user?.id ?? 0,
    oldPass: '',
    newUsername: '',
    newPass: '',
  }
}

function closeModal(): void {
  resetData()
  emit('close')
}

function saveChanges(): void {
  if (!newData.value.oldPass || !newData.value.newUsername.trim() || !newData.value.newPass) {
    return
  }
  emit('save', { ...newData.value, newUsername: newData.value.newUsername.trim() })
}

watch(
  () => props.visible,
  (newValue) => {
    resetData()
    if (!newValue) {
      newData.value.id = 0
    }
  },
)
</script>
