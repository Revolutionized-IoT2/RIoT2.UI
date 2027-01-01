<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { formatRetryMinutes, parseRetryMinutes } from '@/composables/deviceRecovery';

// A device's retryDelaysSeconds, edited in minutes: unset is the node's default, [] turns retries off.
const model = defineModel<number[] | null | undefined>();

const off = computed({
  get: () => model.value?.length === 0,
  set: value => { model.value = value ? [] : null; }
});

const text = ref(formatRetryMinutes(model.value));
watch(model, value => {
  if (JSON.stringify(parseRetryMinutes(text.value)) !== JSON.stringify(value ?? null))
    text.value = formatRetryMinutes(value);
});

function update(value: string) {
  text.value = value;
  const seconds = parseRetryMinutes(value);
  if (seconds !== undefined)
    model.value = seconds;
}

const rules = [(value: string) => parseRetryMinutes(value ?? '') !== undefined
  || 'At most 20 delays of up to 1440 minutes, separated by commas'];
</script>

<template>
  <v-row class="align-center">
    <v-col cols="8">
      <v-text-field :model-value="off ? '' : text" @update:model-value="update" :disabled="off" :rules="rules"
        density="compact" label="Retry delays after a failure (minutes)" placeholder="Node default: 1, 2, 5, 15, 30"
        persistent-placeholder />
    </v-col>
    <v-col cols="4">
      <v-checkbox v-model="off" density="compact" label="No retries" />
    </v-col>
  </v-row>
</template>
