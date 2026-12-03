<template>
  <v-dialog transition="dialog-bottom-transition" width="100%" max-width="780" :persistent="loading">
    <v-card class="sui-modal-card" :loading="loading">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar
            :color="actionMode === 'delete_bulk' ? 'error' : 'primary'"
            variant="tonal"
            size="34"
            rounded="md"
            class="flex-shrink-0"
          >
            <v-icon :icon="actionMode === 'delete_bulk' ? 'mdi-delete-alert-outline' : 'mdi-account-edit-outline'" size="18" />
          </v-avatar>
          <div class="text-subtitle-1 font-weight-semibold text-truncate">
            {{ $t('actions.editbulk') }}
          </div>
        </div>
        <v-btn
          icon="mdi-close"
          variant="text"
          size="small"
          :disabled="loading"
          :aria-label="$t('actions.close')"
          @click="closeModal"
        />
      </div>

      <v-divider />

      <div class="sui-modal-body">
        <div class="sui-section-header">
          <span>{{ $t('actions.action') }}</span>
        </div>

        <v-row>
          <v-col cols="12" sm="6" md="5">
            <v-select
              v-model="actionMode"
              :items="actionModes"
              :label="$t('actions.action')"
              hide-details
              @update:model-value="onActionChange"
            />
          </v-col>
        </v-row>

        <v-row v-if="actionMode === 'change_limits'" class="mt-2">
          <v-col cols="12" sm="4">
            <v-text-field
              v-model.number="editData.addDays"
              type="number"
              :label="$t('bulk.addDays')"
              :suffix="$t('date.d')"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="4">
            <v-text-field
              v-model.number="editData.addVolume"
              type="number"
              :label="$t('bulk.addVolume')"
              :suffix="$t('stats.GB')"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="4">
            <v-select
              v-model="editData.enable"
              :items="enableOptions"
              :label="$t('enable') + ' / ' + $t('disable')"
              clearable
              hide-details
            />
          </v-col>
        </v-row>

        <v-row v-if="actionMode === 'add_inbounds' || actionMode === 'remove_inbounds'" class="mt-2">
          <v-col cols="12">
            <v-select
              v-model="editData.inboundTags"
              :items="inboundTags"
              :label="$t('client.inboundTags')"
              multiple
              chips
              hide-details
            />
          </v-col>
        </v-row>

        <v-alert
          v-if="actionMode === 'delete_bulk'"
          type="error"
          variant="tonal"
          density="compact"
          class="mt-3"
        >
          {{ $t('ui.deleteConfirm') }}
        </v-alert>

        <div class="mt-5">
          <Users :clients="clients" :data="selectedClients" />
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn variant="text" :disabled="loading" @click="closeModal">
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn
          :color="actionMode === 'delete_bulk' ? 'error' : 'primary'"
          variant="flat"
          :loading="loading"
          :disabled="loading || !canSubmit"
          @click="saveChanges"
        >
          {{ actionMode === 'delete_bulk' ? $t('actions.del') : $t('actions.save') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script lang="ts">
import Users from '@/components/Users.vue'
import { i18n } from '@/locales'
import Data from '@/store/modules/data'
import { Client } from '@/types/clients'
import { applyBulkClientChanges, selectTargetClients } from './modalUtils'

export default {
  props: ['visible', 'clients', 'inboundTags'],
  emits: ['close'],
  components: { Users },
  data() {
    return {
      loading: false,
      actionMode: 'change_limits',
      editData: {
        enable: null as boolean | null,
        addDays: 0,
        addVolume: 0,
        inboundTags: [] as number[],
      },
      selectedClients: {
        model: 'none',
        values: [] as any[],
      },
    }
  },
  computed: {
    actionModes() {
      return [
        { title: i18n.global.t('bulk.changeLimits'), value: 'change_limits' },
        { title: i18n.global.t('bulk.addInbounds'), value: 'add_inbounds' },
        { title: i18n.global.t('bulk.removeInbounds'), value: 'remove_inbounds' },
        { title: i18n.global.t('actions.delbulk'), value: 'delete_bulk' },
      ]
    },
    enableOptions() {
      return [
        { title: i18n.global.t('enable'), value: true },
        { title: i18n.global.t('disable'), value: false },
      ]
    },
    targetClients(): Client[] {
      return selectTargetClients<Client>(this.clients, this.selectedClients)
    },
    canSubmit(): boolean {
      if (this.targetClients.length === 0) return false
      if ((this.actionMode === 'add_inbounds' || this.actionMode === 'remove_inbounds') && this.editData.inboundTags.length === 0) {
        return false
      }
      return true
    },
  },
  methods: {
    onActionChange() {
      this.editData.inboundTags = []
    },
    closeModal() {
      if (this.loading) return
      this.$emit('close')
    },
    async saveChanges() {
      if (!this.$props.visible || this.loading || !this.canSubmit) return
      this.loading = true
      try {
        if (this.actionMode === 'delete_bulk') {
          const ids = this.targetClients.map((c: Client) => c.id)
          const success = await Data().save('clients', 'delbulk', ids)
          if (success) this.$emit('close')
          return
        }
        const updatedClients = applyBulkClientChanges(this.targetClients, this.actionMode, this.editData)
        const success = await Data().save('clients', 'editbulk', updatedClients)
        if (success) this.$emit('close')
      } finally {
        this.loading = false
      }
    },
  },
  watch: {
    visible(newVal) {
      if (newVal) {
        this.actionMode = 'change_limits'
        this.editData = { enable: null, addDays: 0, addVolume: 0, inboundTags: [] }
        this.selectedClients = { model: 'none', values: [] }
      }
    },
  },
}
</script>
