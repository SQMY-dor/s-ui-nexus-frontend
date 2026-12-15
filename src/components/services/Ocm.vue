<template>
  <v-card subtitle="OCM (OpenAI Codex Multiplexer)">
    <v-row>
      <v-col cols="12" sm="6">
        <v-text-field
          v-model="data.credential_path"
          :label="$t('types.ocm.credentialPath')"
          hide-details
        />
      </v-col>
      <v-col cols="12" sm="6">
        <v-text-field v-model="data.usages_path" :label="$t('types.ocm.usagesPath')" hide-details />
      </v-col>
      <v-col cols="12" sm="6">
        <v-select
          v-model="data.detour"
          :label="$t('dial.detourText')"
          :items="outTags"
          hide-details
        />
      </v-col>
    </v-row>
    <v-card-title class="sui-service-header">
      <span>{{ $t('types.ocm.users') }}</span>
      <v-btn
        type="button"
        color="primary"
        variant="tonal"
        size="small"
        icon="mdi-plus"
        :aria-label="$t('actions.add')"
        @click="addUser"
      />
    </v-card-title>
    <v-card
      v-for="(user, index) in data.users ?? []"
      :key="index"
      class="sui-service-item border"
      rounded="lg"
    >
      <v-row align="center">
        <v-col cols="auto">
          <v-btn
            type="button"
            color="error"
            variant="text"
            size="small"
            icon="mdi-delete-outline"
            :aria-label="$t('actions.del')"
            @click="delUser(index)"
          />
        </v-col>
        <v-col cols="12" sm="4">
          <v-text-field v-model="user.name" :label="$t('types.ocm.userName')" hide-details />
        </v-col>
        <v-col cols="12" sm="6">
          <v-text-field
            v-model="user.token"
            :label="$t('types.ocm.userToken')"
            type="password"
            hide-details
          />
        </v-col>
      </v-row>
    </v-card>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useDataStore } from '@/store/modules/data'

interface OcmUser {
  name: string
  token: string
}

interface OcmServiceData {
  credential_path?: string
  usages_path?: string
  detour?: string
  users?: OcmUser[]
}

const props = defineProps<{
  data: OcmServiceData
}>()

const dataStore = useDataStore()

const outTags = computed<string[]>(() =>
  [...dataStore.outbounds.map((o) => o.tag), ...dataStore.endpoints.map((e) => e.tag)].filter(
    (tag): tag is string => typeof tag === 'string',
  ),
)

const addUser = (): void => {
  if (!props.data.users) {
    props.data.users = []
  }
  props.data.users.push({ name: '', token: '' })
}

const delUser = (index: number): void => {
  props.data.users?.splice(index, 1)
}
</script>

<style scoped>
.sui-service-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sui-service-item {
  margin-block: 4px;
  margin-inline: 4px;
  padding-block: 8px;
  padding-inline: 8px;
}
</style>
