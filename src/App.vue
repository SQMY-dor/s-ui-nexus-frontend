<template>
  <v-app>
    <a href="#main-content" class="sui-skip-link">Skip to main content</a>
    <v-overlay
      :model-value="loading"
      persistent
      content-class="text-center"
      class="align-center justify-center"
    >
      <v-progress-circular color="primary" indeterminate size="52" width="4" />
      <div class="mt-3 text-body-2">{{ $t('loading') }}</div>
    </v-overlay>
    <Message />
    <router-view />
  </v-app>
</template>

<script setup lang="ts">
import { inject, ref, watchEffect, type Ref } from 'vue'
import Message from '@/components/message.vue'
import { applyDocumentLocale, useLocale } from '@/composables'

const loading = inject<Ref<boolean>>('loading') ?? ref(false)
const { locale } = useLocale()

watchEffect(() => {
  applyDocumentLocale(locale.value)
})

const hostname = document.location.hostname
document.title = hostname ? `S-UI Nexus ${hostname}` : 'S-UI Nexus'
</script>
