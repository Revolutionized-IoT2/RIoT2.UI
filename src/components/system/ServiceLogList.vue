<script setup lang="ts">
import type { ServiceLogEntry } from '@/models/generated/contracts';

// A service's recent warnings and errors, newest first; a text instead when they couldn't be read.
const props = defineProps<{ entries: ServiceLogEntry[] | string | undefined; deviceNames?: Record<string, string> }>();

const emit = defineEmits<{ load: [] }>();

const time = (seconds: number) => new Date(seconds * 1000).toLocaleString();
const device = (id: string) => props.deviceNames?.[id] ?? id;
</script>

<template>
  <div>
    <v-btn size="small" variant="outlined" prepend-icon="mdi-text-box-search-outline" @click="emit('load')">
      {{ entries === undefined ? 'Show warnings and errors' : 'Reload' }}
    </v-btn>
    <div v-if="typeof entries === 'string'" class="text-error text-body-small mt-2">{{ entries }}</div>
    <div v-else-if="entries && entries.length === 0" class="text-body-small mt-2">No warnings or errors since it started.</div>
    <v-table v-else-if="entries" density="compact" class="mt-2">
      <tbody>
        <tr v-for="(entry, index) in entries" :key="index">
          <td class="text-no-wrap align-top">{{ time(entry.timeStamp) }}</td>
          <td class="align-top">
            <v-chip size="x-small" label :color="entry.level === 'warning' ? 'orange' : 'red'">{{ entry.level }}</v-chip>
            <div v-if="entry.count > 1" class="text-body-small text-medium-emphasis">× {{ entry.count }}</div>
          </td>
          <td class="py-1">
            <div class="log-text">{{ entry.message }}</div>
            <div v-if="entry.exception" class="log-text text-medium-emphasis">{{ entry.exception }}</div>
            <div class="text-body-small text-medium-emphasis">
              {{ entry.deviceId ? device(entry.deviceId) + ' · ' : '' }}{{ entry.source }}
            </div>
          </td>
        </tr>
      </tbody>
    </v-table>
  </div>
</template>

<style scoped>
.log-text {
  overflow-wrap: anywhere;
}
</style>
