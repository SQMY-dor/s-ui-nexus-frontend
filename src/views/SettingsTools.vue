<template>
  <div class="sui-settings-tools-page">
    <PageHeader :title="$t('pages.settings')" />

    <div class="sui-luci-tabs-bar mb-4">
      <v-tabs v-model="tab" color="primary" density="comfortable" show-arrows>
        <v-tab value="settings" prepend-icon="mdi-cog-outline">
          {{ $t('settingsTools.settings') }}
        </v-tab>
        <v-tab value="tools" prepend-icon="mdi-wrench-outline">
          {{ $t('settingsTools.tools') }}
        </v-tab>
      </v-tabs>
    </div>

    <v-window v-model="tab" :touch="false">
      <v-window-item value="settings">
        <Settings />
      </v-window-item>
      <v-window-item value="tools">
        <Tools />
      </v-window-item>
    </v-window>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/ui/PageHeader.vue'
import Settings from './Settings.vue'
import Tools from './Tools.vue'

type SettingsTab = 'settings' | 'tools'

const VALID_TABS: readonly SettingsTab[] = ['settings', 'tools']

const route = useRoute()
const router = useRouter()

const isValidTab = (value: string): value is SettingsTab =>
  (VALID_TABS as readonly string[]).includes(value)

const tab = computed<SettingsTab>({
  get: () => {
    const raw = route.query.tab
    const queryTab = typeof raw === 'string' ? raw : Array.isArray(raw) ? String(raw[0] ?? '') : ''
    return isValidTab(queryTab) ? queryTab : 'settings'
  },
  set: (value: SettingsTab) => {
    void router.replace({ query: { ...route.query, tab: value } })
  },
})
</script>

<style scoped>
.sui-luci-tabs-bar {
  border-block-end: 1px solid var(--sui-hairline);
}
</style>
