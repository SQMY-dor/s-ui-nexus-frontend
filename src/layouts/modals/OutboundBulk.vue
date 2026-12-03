<template>
  <v-dialog
    transition="dialog-bottom-transition"
    width="100%"
    max-width="840"
    :persistent="loading"
    :model-value="visible"
    @update:model-value="v => { if (!v && !loading) closeModal() }"
  >
    <v-card class="sui-modal-card" :loading="loading">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-playlist-plus" size="18" />
          </v-avatar>
          <div class="d-flex align-center ga-2 min-w-0">
            <div class="text-subtitle-1 font-weight-semibold text-truncate">
              {{ $t('actions.addbulk') }} {{ $t('objects.outbound') }}
            </div>
            <v-chip v-if="outbounds.length > 0" size="small" variant="tonal" color="primary" class="sui-num">
              {{ outbounds.length }}
            </v-chip>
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
        <template v-if="outbounds.length == 0">
          <p class="text-body-2 text-medium-emphasis mb-3">
            {{ $t('tools.subscriptionSubtitle') }}
          </p>
          <v-row>
            <v-col cols="12">
              <v-text-field
                v-model="link"
                dir="ltr"
                class="sui-mono"
                :label="$t('client.sub')"
                placeholder="http[s]://<domain>[:]<port>/<path>"
                hide-details
                @keydown.enter="linkCheck"
              />
            </v-col>
            <v-col cols="12" class="d-flex align-center justify-space-between flex-wrap ga-2 mt-1">
              <v-checkbox
                v-model="addUrlTest"
                :label="$t('out.addUrlTest')"
                density="compact"
                hide-details
              />
              <v-btn
                color="primary"
                variant="flat"
                :loading="loading"
                :disabled="!link.trim()"
                @click="linkCheck"
              >
                {{ $t('submit') }}
              </v-btn>
            </v-col>
          </v-row>
        </template>

        <div v-else class="sui-table-wrap sui-preview-table">
          <v-data-table
            :items="outbounds"
            :loading="loading"
            :items-per-page="0"
            hide-default-footer
            density="compact"
            :headers="[
              { value: 'check', width: 48 },
              { title: $t('type'), value: 'type' },
              { title: $t('objects.tag'), value: 'tag' },
              { title: $t('out.addr'), value: 'server' },
              { title: $t('objects.tls'), value: 'tls' },
            ]"
          >
            <template v-slot:[`item.check`]="{ index }">
              <v-icon v-if="outChecks[index] == 1" color="success" icon="mdi-check-circle-outline" size="18" />
              <v-icon v-else-if="outChecks[index] == 2" color="error" icon="mdi-close-circle-outline" size="18" />
              <v-progress-circular v-else-if="outChecks[index] == 3" indeterminate size="18" width="2" color="primary" />
              <v-icon v-else icon="mdi-circle-outline" size="16" class="text-medium-emphasis" />
            </template>
            <template v-slot:[`item.type`]="{ item }">
              <v-chip size="small" variant="tonal" color="secondary">{{ item.type }}</v-chip>
            </template>
            <template v-slot:[`item.tag`]="{ item }">
              <span class="sui-mono text-caption">{{ item.tag }}</span>
            </template>
            <template v-slot:[`item.tls`]="{ item }">
              <span class="text-caption">
                {{ Object.hasOwn(item, 'tls') ? $t(item.tls?.enabled ? 'enable' : 'disable') : '-' }}
              </span>
            </template>
            <template v-slot:[`item.server`]="{ item }">
              <span class="sui-mono text-caption" dir="ltr">
                {{ item.server }}{{ item.server_port ? ':' + item.server_port : '' }}
              </span>
            </template>
          </v-data-table>
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn variant="text" :disabled="loading" @click="closeModal">
          {{ $t('actions.close') }}
        </v-btn>
        <v-btn
          color="primary"
          variant="flat"
          :loading="loading"
          :disabled="loading || outbounds.length == 0"
          @click="saveChanges"
        >
          {{ $t('actions.save') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script lang="ts">
import HttpUtils from '@/plugins/httputil'
import RandomUtil from '@/plugins/randomUtil'
import Data from '@/store/modules/data'
import { createOutbound, Outbound } from '@/types/outbounds'
import { clonePlain, deduplicateTag } from './modalUtils'

export default {
  props: ['visible', 'outboundTags'],
  emits: ['close'],
  data() {
    return {
      loading: false,
      link: '',
      outbounds: <Outbound[]>[],
      outChecks: <number[]>[],
      addUrlTest: false,
      generatedUrlTestIndex: -1,
    }
  },
  methods: {
    resetData() {
      this.outbounds = []
      this.outChecks = []
      this.link = ''
      this.addUrlTest = false
      this.generatedUrlTestIndex = -1
      this.loading = false
    },
    closeModal() {
      if (this.loading) return
      this.resetData()
      this.$emit('close')
    },
    async linkCheck() {
      if (this.loading || !this.link.trim()) return
      this.loading = true
      this.outbounds = []
      this.outChecks = []
      this.generatedUrlTestIndex = -1
      try {
        const msg = await HttpUtils.post('api/subConvert', { link: this.link.trim() })
        if (msg.success && Array.isArray(msg.obj) && msg.obj.length > 0) {
          const store = Data()
          const usedTags = new Set<string>([
            ...(Array.isArray(this.outboundTags) ? this.outboundTags : []),
            ...(store.outbounds ?? []).map((o: any) => String(o.tag ?? '').trim()),
            ...(store.endpoints ?? []).map((e: any) => String(e.tag ?? '').trim()),
          ].filter(Boolean))

          msg.obj.forEach((raw: any) => {
            const item = clonePlain(raw ?? {})
            item.tag = deduplicateTag(item.tag, item.type || 'outbound', usedTags)
            this.outbounds.push(clonePlain(createOutbound(item.type, item)))
            this.outChecks.push(0)
          })
          if (this.addUrlTest && this.outbounds.length > 0) {
            const urlTestTag = deduplicateTag('urltest-' + RandomUtil.randomSeq(3), 'urltest', usedTags)
            const memberTags = this.outbounds.map((o: Outbound) => o.tag)
            this.generatedUrlTestIndex = this.outbounds.length
            this.outbounds.push(clonePlain(createOutbound('urltest', {
              tag: urlTestTag,
              outbounds: memberTags,
              interrupt_exist_connections: false,
              interval: '30s',
            })))
            this.outChecks.push(0)
          }
        }
      } finally {
        this.loading = false
      }
    },
    async saveChanges() {
      if (!this.$props.visible || this.loading || this.outbounds.length === 0) return

      // Check duplicate tags against both existing store tags and other items in the batch
      const seenBatchTags = new Set<string>()
      this.outbounds.forEach((o: Outbound, index: number) => {
        if (this.outChecks[index] === 1) {
          seenBatchTags.add(String(o.tag || '').trim())
          return
        }
        const normalizedTag = String(o.tag || '').trim()
        const isDuplicatedTag = !normalizedTag || seenBatchTags.has(normalizedTag) || Data().checkTag('outbound', 0, normalizedTag)
        if (!isDuplicatedTag) seenBatchTags.add(normalizedTag)
        this.outChecks[index] = isDuplicatedTag ? 2 : 0
      })

      // Save sequentially to avoid racing SQLite transactions and sing-box reloads
      this.loading = true
      const failedTags = new Set<string>()
      try {
        for (let index = 0; index < this.outbounds.length; index++) {
          if (!this.$props.visible) break
          if (this.outChecks[index] === 1 || this.outChecks[index] === 2) {
            if (this.outChecks[index] === 2) failedTags.add(this.outbounds[index].tag)
            continue
          }
          const outboundToSave = clonePlain(this.outbounds[index])
          if (index === this.generatedUrlTestIndex && outboundToSave.type === 'urltest' && Array.isArray(outboundToSave.outbounds)) {
            outboundToSave.outbounds = outboundToSave.outbounds.filter((tag: string) => !failedTags.has(tag))
            if (outboundToSave.outbounds.length === 0) {
              this.outChecks[index] = 2
              continue
            }
          }
          this.outChecks[index] = 3
          const success = await Data().save('outbounds', 'new', outboundToSave)
          if (success) {
            this.outChecks[index] = 1
          } else {
            this.outChecks[index] = 2
            failedTags.add(this.outbounds[index].tag)
          }
        }
      } finally {
        this.loading = false
      }
    },
  },
  computed: {
    newOutboundTags(): string[] {
      return this.outbounds.map((o: Outbound) => o.tag)
    },
  },
  watch: {
    visible(v) {
      if (v) {
        this.resetData()
      }
    },
  },
}
</script>

<style scoped>
.sui-preview-table {
  border: 1px solid var(--sui-hairline);
  border-radius: var(--sui-radius-md);
}
</style>
