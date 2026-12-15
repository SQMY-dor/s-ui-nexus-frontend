<template>
  <Drawer :is-mobile="isMobile" :open="open" :rail="isRail" @update:open="setOpen" />
  <AppBar
    :is-mobile="isMobile"
    :rail="isRail"
    @toggle-drawer="toggleOpen"
    @toggle-rail="toggleRail"
  />
  <DefaultView />
</template>

<script setup lang="ts">
import { useDrawer } from '@/composables'
import AppBar from './AppBar.vue'
import Drawer from './Drawer.vue'
import DefaultView from './View.vue'

const { isMobile, open, isRail, setOpen, toggleOpen, toggleRail } = useDrawer()
</script>
