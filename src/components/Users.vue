<template>
  <v-card :subtitle="$t('pages.clients')">
    <v-row>
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="data.model"
          :items="initUsersModels"
          hide-details
          @update:model-value="data.values = []"
        />
      </v-col>
      <v-col v-if="data.model === 'group'" cols="12" sm="6" md="4">
        <v-select
          v-model="selectedGroups"
          multiple
          chips
          :items="groupNames"
          :label="$t('client.group')"
          hide-details
        />
      </v-col>
      <v-col v-if="data.model === 'client'" cols="12" sm="8">
        <v-select
          v-model="selectedClientIds"
          multiple
          chips
          :items="clientNames"
          :label="$t('pages.clients')"
          hide-details
        />
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { type InitUsersModel } from '@/plugins/inbounds'

interface UserPickerClient {
  id?: number
  name: string
  group?: string | null
}

interface UsersSelection {
  model: InitUsersModel | string
  values: Array<string | number>
}

const props = defineProps<{
  data: UsersSelection
  clients?: UserPickerClient[]
}>()

const { t } = useI18n()

const initUsersModels = computed<Array<{ title: string; value: InitUsersModel }>>(() => [
  { title: t('none'), value: 'none' },
  { title: t('all'), value: 'all' },
  { title: t('client.group'), value: 'group' },
  { title: t('pages.clients'), value: 'client' },
])

const clientNames = computed<Array<{ title: string; value: number }>>(() =>
  (props.clients ?? [])
    .filter((client): client is UserPickerClient & { id: number } => client.id !== undefined)
    .map((client) => ({ title: client.name, value: client.id })),
)

const groupNames = computed<string[]>(() =>
  Array.from(new Set((props.clients ?? []).map((client) => client.group ?? ''))),
)

const selectedGroups = computed<string[]>({
  get: () => props.data.values.filter((value): value is string => typeof value === 'string'),
  set: (values: string[]) => {
    props.data.values = values
  },
})

const selectedClientIds = computed<number[]>({
  get: () => props.data.values.filter((value): value is number => typeof value === 'number'),
  set: (values: number[]) => {
    props.data.values = values
  },
})
</script>
