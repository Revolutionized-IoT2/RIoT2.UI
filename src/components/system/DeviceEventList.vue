<script setup lang="ts">
import { computed } from 'vue';
import type { DeviceEvent } from '@/models/systemHealth';
import { eventLook } from '@/composables/systemHealthLook';

// Device failures, retries and recoveries and nodes going offline, newest first (I67).
const props = defineProps<{ events: DeviceEvent[] }>();

const rows = computed(() => props.events.map(event => ({ event, look: eventLook(event) })));
const time = (value: string) => new Date(value).toLocaleString();
</script>

<template>
  <div v-if="rows.length === 0">Nothing has failed since the orchestrator started.</div>
  <v-list v-else density="compact" max-height="360">
    <v-list-item v-for="(row, index) in rows" :key="index" :title="row.look.label" :subtitle="row.look.detail[0]">
      <template v-slot:prepend>
        <v-icon :color="row.look.color">{{ row.look.icon }}</v-icon>
      </template>
      <template v-slot:append>
        <span class="text-body-small text-medium-emphasis">{{ time(row.event.at) }}</span>
      </template>
    </v-list-item>
  </v-list>
</template>
