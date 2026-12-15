<template>
  <v-card subtitle="URL Test">
    <v-row>
      <v-col cols="12" sm="6">
        <v-combobox
          v-model="model.outbounds"
          :items="tags"
          :label="$t('pages.outbounds')"
          multiple
          chips
          hide-details
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col v-if="optionUrl" cols="12" sm="6">
        <v-text-field v-model="model.url" :label="$t('types.lb.testUrl')" hide-details />
      </v-col>
    </v-row>
    <v-row>
      <v-col v-if="optionInterval" cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="interval"
          :label="$t('types.lb.interval')"
          hide-details
          type="number"
          min="3"
          :suffix="$t('date.s')"
        />
      </v-col>
      <v-col v-if="optionTolerance" cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="tolerance"
          :label="$t('types.lb.tolerance')"
          hide-details
          type="number"
          min="0"
          :suffix="$t('date.ms')"
        />
      </v-col>
      <v-col v-if="optionIdle" cols="12" sm="6" md="4">
        <v-text-field
          v-model.number="idleTimeout"
          :label="$t('transport.idleTimeout')"
          hide-details
          type="number"
          min="0"
          :suffix="$t('date.m')"
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col cols="12" sm="6">
        <v-switch
          v-model="model.interrupt_exist_connections"
          color="primary"
          :label="$t('types.lb.interruptConn')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-card-actions>
      <v-spacer />
      <v-menu v-model="menu" :close-on-content-click="false" location="start">
        <template #activator="{ props: activatorProps }">
          <v-btn type="button" v-bind="activatorProps" variant="tonal">
            {{ $t('types.lb.urlTestOptions') }}
          </v-btn>
        </template>
        <v-card>
          <v-list>
            <v-list-item>
              <v-switch
                v-model="optionUrl"
                color="primary"
                :label="$t('types.lb.testUrl')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionInterval"
                color="primary"
                :label="$t('types.lb.interval')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionTolerance"
                color="primary"
                :label="$t('types.lb.tolerance')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionIdle"
                color="primary"
                :label="$t('transport.idleTimeout')"
                hide-details
              />
            </v-list-item>
          </v-list>
        </v-card>
      </v-menu>
    </v-card-actions>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { type Outbound, type URLTest } from '@/types/outbounds'
import { formatDuration, parseDuration } from '../helpers'

const props = defineProps<{
  data?: Outbound | URLTest
  tags?: string[]
}>()

const model = computed<URLTest>(() => (props.data ?? {}) as URLTest)
const menu = ref(false)

const optionUrl = computed<boolean>({
  get() {
    return model.value.url !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.url = v ? 'https://www.gstatic.com/generate_204' : undefined
  },
})

const optionInterval = computed<boolean>({
  get() {
    return model.value.interval !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.interval = v ? '3s' : undefined
  },
})

const optionTolerance = computed<boolean>({
  get() {
    return model.value.tolerance !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.tolerance = v ? 50 : undefined
  },
})

const optionIdle = computed<boolean>({
  get() {
    return model.value.idle_timeout !== undefined
  },
  set(v: boolean) {
    if (!props.data) {
      return
    }
    model.value.idle_timeout = v ? '30m' : undefined
  },
})

const interval = computed<number>({
  get() {
    return parseDuration(model.value.interval, 's', 3)
  },
  set(v: number | string) {
    if (!props.data) {
      return
    }
    model.value.interval = formatDuration(v, 's', 1) ?? '3s'
  },
})

const tolerance = computed<number>({
  get() {
    const n = Number(model.value.tolerance)
    return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0
  },
  set(v: number | string) {
    if (!props.data) {
      return
    }
    const n = typeof v === 'number' ? v : Number(v)
    model.value.tolerance = Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0
  },
})

const idleTimeout = computed<number>({
  get() {
    return parseDuration(model.value.idle_timeout, 'm', 30)
  },
  set(v: number | string) {
    if (!props.data) {
      return
    }
    model.value.idle_timeout = formatDuration(v, 'm', 1) ?? '0m'
  },
})
</script>
