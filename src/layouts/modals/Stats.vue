<template>
  <v-dialog
    transition="dialog-bottom-transition"
    width="100%"
    max-width="880"
    :model-value="isOpen"
    @update:model-value="onDialogUpdate"
  >
    <v-card class="sui-modal-card" :loading="loading">
      <div class="sui-modal-header">
        <div class="d-flex align-center ga-3 min-w-0">
          <v-avatar color="primary" variant="tonal" size="34" rounded="md" class="flex-shrink-0">
            <v-icon icon="mdi-chart-timeline-variant" size="18" aria-hidden="true" />
          </v-avatar>
          <div class="d-flex align-center ga-2 flex-wrap min-w-0">
            <div class="text-subtitle-1 font-weight-semibold text-truncate">
              {{ $t('stats.graphTitle') }}
            </div>
            <v-chip
              v-if="props.resource && props.tag"
              size="small"
              variant="tonal"
              color="secondary"
              class="sui-mono"
            >
              {{ $t('objects.' + props.resource) }} · {{ props.tag }}
            </v-chip>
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
        <div class="d-flex align-center justify-space-between flex-wrap ga-3 mb-4">
          <v-btn-toggle
            v-model="limit"
            mandatory
            color="primary"
            variant="outlined"
            density="compact"
            divided
            class="sui-period-toggle"
            @update:model-value="changePeriod"
          >
            <v-btn
              v-for="p in periods"
              :key="String(p.value)"
              type="button"
              :value="p.value"
              size="small"
              class="sui-num"
            >
              {{ p.title }}
            </v-btn>
          </v-btn-toggle>

          <div v-if="loaded" class="d-flex align-center ga-4 sui-num text-body-2" dir="ltr">
            <span class="d-inline-flex align-center ga-1 text-upload font-weight-medium">
              <v-icon icon="mdi-arrow-up" size="15" aria-hidden="true" />
              {{ totalUploadText }}
            </span>
            <span class="d-inline-flex align-center ga-1 text-download font-weight-medium">
              <v-icon icon="mdi-arrow-down" size="15" aria-hidden="true" />
              {{ totalDownloadText }}
            </span>
            <span class="text-medium-emphasis">
              {{ totalCombinedText }}
            </span>
          </div>
        </div>

        <v-alert
          v-if="alert"
          :text="$t('noData')"
          type="warning"
          variant="tonal"
          density="compact"
          class="mb-3"
        />

        <div id="container" class="sui-chart-wrap">
          <v-skeleton-loader v-if="loading && !loaded" class="mx-auto" type="image" height="300" />
          <LineChart
            v-else-if="loaded"
            :key="chartThemeKey"
            :data="chartData"
            :options="chartOptions"
          />
        </div>
      </div>

      <v-divider />

      <div class="sui-modal-actions">
        <v-btn
          type="button"
          variant="tonal"
          prepend-icon="mdi-refresh"
          :loading="loading"
          @click="loadData"
        >
          {{ $t('actions.update') }}
        </v-btn>
        <v-spacer />
        <v-btn type="button" variant="text" @click="closeModal">
          {{ $t('actions.close') }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  type ChartData,
  type ChartOptions,
  type TooltipItem,
} from 'chart.js'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Line as LineChart } from 'vue-chartjs'
import { useTheme } from 'vuetify'
import { i18n } from '@/locales'
import { getChartPalette, type ChartPalette } from '@/plugins/chartTheme'
import { HttpUtils } from '@/plugins/httputil'
import { HumanReadable } from '@/plugins/utils'
import { bucketTrafficStats } from './modalUtils'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
)

interface Props {
  modelValue?: boolean
  visible?: boolean
  resource?: string
  tag?: string
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  visible: false,
  resource: '',
  tag: '',
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  close: []
}>()

interface TrafficStatRecord {
  direction?: boolean
  dateTime: number
  traffic: number
}

const LOCALE_MAP: Readonly<Record<string, string>> = {
  zhHans: 'zh-CN',
  zhHant: 'zh-TW',
  fa: 'fa-IR',
  vi: 'vi-VN',
  ru: 'ru-RU',
  ja: 'ja-JP',
  fr: 'fr-FR',
  la: 'la',
}

const theme = useTheme()

const loading = ref(false)
const loaded = ref(false)
const alert = ref(false)
let intervalId: ReturnType<typeof setInterval> | null = null
let requestSeq = 0
const limit = ref<number | string>(1)
const chartLabels = ref<string[]>([])
const uplinkData = ref<(number | null)[]>([])
const downlinkData = ref<(number | null)[]>([])

const isOpen = computed<boolean>(() => props.modelValue ?? props.visible)

const periods = computed<{ value: number | string; title: string }[]>(() => [
  { value: 'live', title: i18n.global.t('stats.live') },
  { value: 1, title: i18n.global.n(1) + i18n.global.t('date.h') },
  { value: 6, title: i18n.global.n(6) + i18n.global.t('date.h') },
  { value: 12, title: i18n.global.n(12) + i18n.global.t('date.h') },
  { value: 24, title: i18n.global.n(1) + i18n.global.t('date.d') },
  { value: 48, title: i18n.global.n(2) + i18n.global.t('date.d') },
  { value: 240, title: i18n.global.n(10) + i18n.global.t('date.d') },
  { value: 480, title: i18n.global.n(20) + i18n.global.t('date.d') },
  { value: 720, title: i18n.global.n(30) + i18n.global.t('date.d') },
  { value: 1440, title: i18n.global.n(60) + i18n.global.t('date.d') },
  { value: 2160, title: i18n.global.n(90) + i18n.global.t('date.d') },
])

const palette = computed<ChartPalette>(() => getChartPalette(theme))

const chartThemeKey = computed<string>(() => (palette.value.isDark ? 'dark' : 'light'))

const chartData = computed<ChartData<'line'>>(() => {
  const p = palette.value
  return {
    labels: chartLabels.value,
    datasets: [
      {
        label: i18n.global.t('stats.upload'),
        backgroundColor: p.uploadFill,
        borderColor: p.upload,
        pointBackgroundColor: p.upload,
        pointBorderColor: p.upload,
        fill: true,
        spanGaps: true,
        data: uplinkData.value,
      },
      {
        label: i18n.global.t('stats.download'),
        backgroundColor: p.downloadFill,
        borderColor: p.download,
        pointBackgroundColor: p.download,
        pointBorderColor: p.download,
        fill: true,
        spanGaps: true,
        data: downlinkData.value,
      },
    ],
  }
})

const chartOptions = computed<ChartOptions<'line'>>(() => {
  const p = palette.value
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      intersect: false,
      mode: 'index',
    },
    elements: {
      line: {
        borderWidth: 2,
        tension: 0.2,
      },
      point: {
        pointStyle: 'circle',
        radius: 2,
        hoverRadius: 5,
        borderWidth: 1,
      },
    },
    plugins: {
      legend: {
        labels: {
          color: p.textColor,
          font: {
            family: p.fontFamily,
            size: 12,
          },
          usePointStyle: true,
          boxWidth: 8,
        },
      },
      tooltip: {
        backgroundColor: p.tooltipBg,
        titleColor: p.tooltipText,
        bodyColor: p.tooltipText,
        footerColor: p.mutedColor,
        borderColor: p.tooltipBorder,
        borderWidth: 1,
        padding: 10,
        titleFont: { family: p.fontFamily },
        bodyFont: { family: p.fontFamily },
        footerFont: { family: p.fontFamily, weight: 'bold' },
        callbacks: {
          label: (ctx: TooltipItem<'line'>): string => {
            const val = typeof ctx.raw === 'number' ? HumanReadable.sizeFormat(ctx.raw) : '-'
            return `${ctx.dataset.label ?? ''}: ${val}`
          },
          footer: (items: TooltipItem<'line'>[]): string =>
            HumanReadable.sizeFormat(items.reduce((acc, c) => acc + (Number(c.raw) || 0), 0)),
        },
      },
    },
    scales: {
      x: {
        grid: {
          color: p.gridColor,
        },
        border: {
          color: p.borderColor,
        },
        ticks: {
          color: p.mutedColor,
          maxRotation: 0,
          autoSkip: true,
          maxTicksLimit: 8,
          font: {
            family: p.fontFamily,
            size: 11,
          },
        },
      },
      y: {
        grid: {
          color: p.gridColor,
        },
        border: {
          color: p.borderColor,
        },
        beginAtZero: true,
        ticks: {
          color: p.mutedColor,
          font: {
            family: p.fontFamily,
            size: 11,
          },
          callback: (label: string | number): string => {
            const numeric = Number(label)
            return numeric === 0 ? '0' : HumanReadable.sizeFormat(numeric, 0)
          },
          count: 8,
        },
      },
    },
  }
})

const totalUpload = computed<number>(() =>
  uplinkData.value.reduce<number>((sum, val) => sum + (val ?? 0), 0),
)
const totalDownload = computed<number>(() =>
  downlinkData.value.reduce<number>((sum, val) => sum + (val ?? 0), 0),
)
const totalUploadText = computed<string>(() => HumanReadable.sizeFormat(totalUpload.value))
const totalDownloadText = computed<string>(() => HumanReadable.sizeFormat(totalDownload.value))
const totalCombinedText = computed<string>(() =>
  HumanReadable.sizeFormat(totalUpload.value + totalDownload.value),
)

const stopLiveTimer = (): void => {
  if (intervalId !== null) {
    clearInterval(intervalId)
    intervalId = null
  }
}

const dateLocale = (): string => {
  const selected = String(i18n.global.locale.value)
  return LOCALE_MAP[selected] ?? 'en-US'
}

const formatLabel = (step: number, locale: string): string =>
  new Date(step).toLocaleString(locale, {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })

const loadData = async (): Promise<void> => {
  const seq = ++requestSeq
  loading.value = true
  try {
    const requestLimit = limit.value === 'live' ? 1 : Number(limit.value)
    const data = await HttpUtils.get<TrafficStatRecord[]>('api/stats', {
      resource: props.resource,
      tag: props.tag,
      limit: requestLimit,
    })
    if (seq !== requestSeq || !isOpen.value) {
      return
    }
    if (data.success) {
      const obj = Array.isArray(data.obj) ? data.obj : []
      const locale = dateLocale()
      const now = Date.now()
      const bucketed = bucketTrafficStats(obj, now, requestLimit, 360)
      chartLabels.value = bucketed.stepTimes.map((step) => formatLabel(step, locale))
      uplinkData.value = obj.length > 0 ? bucketed.uplinkData : bucketed.stepTimes.map(() => 0)
      downlinkData.value = obj.length > 0 ? bucketed.downlinkData : bucketed.stepTimes.map(() => 0)
      loaded.value = true
      alert.value = obj.length === 0
    } else {
      alert.value = true
      loaded.value = false
    }
  } finally {
    if (seq === requestSeq) {
      loading.value = false
    }
  }
}

const changePeriod = (): void => {
  stopLiveTimer()
  void loadData()
  if (limit.value === 'live' && isOpen.value) {
    intervalId = setInterval(() => {
      if (!isOpen.value) {
        stopLiveTimer()
        return
      }
      if (!loading.value) {
        void loadData()
      }
    }, 10000)
  }
}

const closeModal = (): void => {
  stopLiveTimer()
  emit('update:modelValue', false)
  emit('close')
}

const onDialogUpdate = (value: boolean): void => {
  if (!value) {
    closeModal()
  } else {
    emit('update:modelValue', true)
  }
}

onBeforeUnmount(() => {
  requestSeq++
  stopLiveTimer()
})

watch(isOpen, (open) => {
  stopLiveTimer()
  if (open) {
    limit.value = 1
    void loadData()
  } else {
    requestSeq++
    loading.value = false
    loaded.value = false
    alert.value = false
    chartLabels.value = []
    uplinkData.value = []
    downlinkData.value = []
  }
})
</script>

<style scoped>
.sui-modal-body .sui-period-toggle.v-btn-toggle {
  flex-wrap: wrap;
  block-size: auto;
}

.sui-chart-wrap {
  block-size: 360px;
  max-block-size: 48vh;
  padding: 12px;
  border-radius: var(--sui-radius-md);
  border: 1px solid var(--sui-hairline);
  background-color: rgb(var(--v-theme-surface-light));
}
</style>
