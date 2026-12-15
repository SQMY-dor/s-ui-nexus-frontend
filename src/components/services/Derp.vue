<template>
  <v-card subtitle="DERP">
    <v-row>
      <v-col cols="12" sm="8">
        <v-text-field
          v-model="data.config_path"
          :label="$t('types.derp.configPath')"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row v-if="optionHome">
      <v-col cols="12" sm="8">
        <v-text-field
          v-model="data.home"
          :label="$t('pages.home')"
          placeholder="blank | http[s]://example.com:port/path"
          hide-details
        />
      </v-col>
    </v-row>
    <v-row v-if="optionVerifyCE">
      <v-col cols="12" sm="8">
        <v-select
          v-model="data.verify_client_endpoint"
          :label="$t('types.derp.verifyClientEndpoint')"
          :items="tsTags ?? []"
          multiple
          hide-details
        />
      </v-col>
    </v-row>
    <template v-if="optionVerifyCU">
      <v-card-title>
        <v-row align="center">
          <v-col>{{ $t('types.derp.verifyClientUrl') }}</v-col>
          <v-col cols="auto">
            <v-btn
              type="button"
              color="primary"
              variant="tonal"
              size="small"
              icon="mdi-plus"
              :aria-label="$t('actions.add')"
              @click="addVerifyClientUrl"
            />
          </v-col>
        </v-row>
      </v-card-title>
      <v-card
        v-for="(clientUrl, index) in data.verify_client_url ?? []"
        :key="index"
        class="sui-derp-card border"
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
              @click="removeVerifyClientUrl(index)"
            />
          </v-col>
          <v-col cols="11">
            <v-text-field
              v-model="clientUrl.url"
              :label="$t('types.derp.verifyClientUrl')"
              hide-details
            />
            <Dial :dial="clientUrl" />
          </v-col>
        </v-row>
      </v-card>
    </template>
    <template v-if="optionMesh">
      <v-card-title>
        <v-row align="center">
          <v-col>{{ $t('types.derp.meshWith') }}</v-col>
          <v-col cols="auto">
            <v-btn
              type="button"
              color="primary"
              variant="tonal"
              size="small"
              icon="mdi-plus"
              :aria-label="$t('actions.add')"
              @click="addMeshPeer"
            />
          </v-col>
        </v-row>
      </v-card-title>
      <v-card
        v-for="(mesh, index) in data.mesh_with ?? []"
        :key="index"
        class="sui-derp-card border"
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
              @click="removeMeshPeer(index)"
            />
          </v-col>
          <v-col cols="11">
            <v-row>
              <v-col cols="12" sm="6" md="4">
                <v-text-field v-model="mesh.server" :label="$t('out.addr')" hide-details />
              </v-col>
              <v-col cols="12" sm="6" md="4">
                <v-text-field
                  v-model.number="mesh.server_port"
                  :label="$t('out.port')"
                  type="number"
                  hide-details
                />
              </v-col>
              <v-col cols="12" sm="6" md="4">
                <v-text-field v-model="mesh.host" :label="$t('transport.host')" hide-details />
              </v-col>
            </v-row>
            <Dial :dial="mesh" />
            <OutTLS :outbound="mesh" />
          </v-col>
        </v-row>
      </v-card>
      <v-row>
        <v-col cols="auto">
          <v-btn-toggle
            v-model="usePskText"
            class="rounded-xl"
            density="compact"
            variant="outlined"
            mandatory
          >
            <v-btn type="button" @click="selectPskText">{{ $t('types.derp.meshPsk') }}</v-btn>
            <v-btn type="button" @click="selectPskFile">{{ $t('types.derp.meshPskFile') }}</v-btn>
          </v-btn-toggle>
        </v-col>
      </v-row>
      <v-row v-if="usePskText === 1">
        <v-col cols="12">
          <v-text-field
            v-model="data.mesh_psk_file"
            :label="$t('types.derp.meshPskFile')"
            hide-details
          />
        </v-col>
      </v-row>
      <v-row v-else>
        <v-col cols="12">
          <v-text-field
            v-model="data.mesh_psk"
            :label="$t('types.derp.meshPsk')"
            :type="showMeshPsk ? 'text' : 'password'"
            hide-details
          >
            <template #append-inner>
              <v-btn
                type="button"
                :icon="showMeshPsk ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                variant="text"
                size="x-small"
                :aria-label="showMeshPsk ? $t('ui.hidePassword') : $t('ui.showPassword')"
                :aria-pressed="showMeshPsk"
                @click="showMeshPsk = !showMeshPsk"
              />
            </template>
          </v-text-field>
        </v-col>
      </v-row>
    </template>
    <template v-if="optionStun && data.stun">
      <v-card :title="$t('types.derp.stun')" class="sui-derp-card border" rounded="lg">
        <Listen :data="data.stun" :in-tags="inTags" />
      </v-card>
    </template>
    <v-card-actions>
      <v-spacer />
      <v-menu v-model="menu" :close-on-content-click="false" location="start">
        <template #activator="{ props: activatorProps }">
          <v-btn v-bind="activatorProps" type="button" variant="tonal">
            {{ $t('types.derp.options') }}
          </v-btn>
        </template>
        <v-card>
          <v-list>
            <v-list-item>
              <v-switch
                v-model="optionVerifyCE"
                color="primary"
                :label="$t('types.derp.verifyClientEndpoint')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionVerifyCU"
                color="primary"
                :label="$t('types.derp.verifyClientUrl')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionHome"
                color="primary"
                :label="$t('pages.home')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionMesh"
                color="primary"
                :label="$t('types.derp.meshWith')"
                hide-details
              />
            </v-list-item>
            <v-list-item>
              <v-switch
                v-model="optionStun"
                color="primary"
                :label="$t('types.derp.stun')"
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
import { computed, ref, watch } from 'vue'
import Dial from '@/components/Dial.vue'
import { type DerpMeshPeer, type DerpStun, type DerpVerifyClientUrl } from '@/types/services'
import Listen from '../Listen.vue'
import OutTLS from '../tls/OutTLS.vue'

interface DerpServiceData {
  config_path?: string
  home?: string
  verify_client_endpoint?: string[]
  verify_client_url?: DerpVerifyClientUrl[]
  mesh_with?: DerpMeshPeer[]
  mesh_psk?: string
  mesh_psk_file?: string
  stun?: DerpStun
}

const props = defineProps<{
  data: DerpServiceData
  tsTags?: string[]
  inTags?: string[]
}>()

const menu = ref(false)
const showMeshPsk = ref(false)
const usePskText = ref<number>(
  props.data.mesh_psk === undefined && props.data.mesh_psk_file !== undefined ? 1 : 0,
)

watch(
  () => props.data,
  (next) => {
    showMeshPsk.value = false
    usePskText.value = next.mesh_psk === undefined && next.mesh_psk_file !== undefined ? 1 : 0
  },
)

const addVerifyClientUrl = (): void => {
  if (!props.data.verify_client_url) {
    props.data.verify_client_url = []
  }
  props.data.verify_client_url.push({ url: '' })
}

const removeVerifyClientUrl = (index: number): void => {
  props.data.verify_client_url?.splice(index, 1)
}

const addMeshPeer = (): void => {
  if (!props.data.mesh_with) {
    props.data.mesh_with = []
  }
  props.data.mesh_with.push({ tls: {} })
}

const removeMeshPeer = (index: number): void => {
  props.data.mesh_with?.splice(index, 1)
}

const selectPskText = (): void => {
  delete props.data.mesh_psk_file
}

const selectPskFile = (): void => {
  delete props.data.mesh_psk
}

const optionVerifyCE = computed<boolean>({
  get: () => props.data.verify_client_endpoint !== undefined,
  set: (v: boolean) => {
    props.data.verify_client_endpoint = v ? [] : undefined
  },
})

const optionVerifyCU = computed<boolean>({
  get: () => props.data.verify_client_url !== undefined,
  set: (v: boolean) => {
    props.data.verify_client_url = v ? [{ url: '' }] : undefined
  },
})

const optionHome = computed<boolean>({
  get: () => props.data.home !== undefined,
  set: (v: boolean) => {
    props.data.home = v ? '' : undefined
  },
})

const optionMesh = computed<boolean>({
  get: () => props.data.mesh_with !== undefined,
  set: (v: boolean) => {
    if (v) {
      usePskText.value = 0
      props.data.mesh_with = [{ tls: {} }]
      delete props.data.mesh_psk_file
      props.data.mesh_psk = ''
    } else {
      delete props.data.mesh_with
      delete props.data.mesh_psk_file
      delete props.data.mesh_psk
    }
  },
})

const optionStun = computed<boolean>({
  get: () => props.data.stun !== undefined,
  set: (v: boolean) => {
    props.data.stun = v ? { enabled: true } : undefined
  },
})
</script>

<style scoped>
.sui-derp-card {
  padding-block: 8px;
  padding-inline: 8px;
}
</style>
