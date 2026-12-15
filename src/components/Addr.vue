<template>
  <v-row>
    <v-col cols="12" sm="6" md="4">
      <v-text-field v-model="addr.server" :label="$t('out.addr')" hide-details required />
    </v-col>
    <v-col cols="12" sm="6" md="4">
      <v-text-field
        v-model.number="addr.server_port"
        :label="$t('out.port')"
        hide-details
        type="number"
        required
      />
    </v-col>
    <v-col v-if="optionRemark" cols="12" sm="6" md="4">
      <v-text-field v-model="addr.remark" :label="$t('in.remark')" hide-details />
    </v-col>
  </v-row>
  <OutTLS v-if="optionTLS" :outbound="tlsOutbound" />
  <v-row>
    <v-spacer />
    <v-col cols="auto" align="end" justify="center">
      <v-menu v-model="menu" :close-on-content-click="false" location="start">
        <template #activator="{ props: menuProps }">
          <v-btn v-bind="menuProps" type="button" variant="tonal">
            {{ $t('in.mdOption') }}
          </v-btn>
        </template>
        <v-card>
          <v-list>
            <v-list-item>
              <v-switch
                v-model="optionRemark"
                color="primary"
                :label="$t('in.remark')"
                hide-details
              />
            </v-list-item>
            <v-list-item v-if="hasTls">
              <v-switch
                v-model="optionTLS"
                color="primary"
                :label="$t('objects.tls')"
                hide-details
              />
            </v-list-item>
          </v-list>
        </v-card>
      </v-menu>
    </v-col>
  </v-row>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import OutTLS from '@/components/tls/OutTLS.vue'
import { type oTls } from '@/types/tls'

interface AddrTarget {
  server: string
  server_port: number
  remark?: string
  tls?: oTls | boolean
}

const props = defineProps<{
  addr: AddrTarget
  hasTls?: boolean
}>()

const menu = ref(false)

const tlsOutbound = computed<{ tls?: oTls }>(() => props.addr as { tls?: oTls })

const optionTLS = computed<boolean>({
  get: () => props.addr.tls !== undefined,
  set: (value: boolean) => {
    props.addr.tls = value ? { enabled: true } : undefined
  },
})

const optionRemark = computed<boolean>({
  get: () => props.addr.remark !== undefined,
  set: (value: boolean) => {
    props.addr.remark = value ? '' : undefined
  },
})
</script>
