<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useSystemStore } from '@/stores/systemStore';
import { connection } from '@/composables/connectionState';
import { checkColor, formatDuration, healthSummary } from '@/composables/systemHealthLook';
import NodeHealthList from '@/components/system/NodeHealthList.vue';
import OutboxSummaryPanel from '@/components/system/OutboxSummaryPanel.vue';
import DeviceEventList from '@/components/system/DeviceEventList.vue';
import ServiceLogList from '@/components/system/ServiceLogList.vue';
import type { DeviceHealth, NodeHealth } from '@/models/systemHealth';

// The System page (I46): the UI's own connections, the orchestrator's checks, every node with its history and
// devices, the failures and recoveries, warnings and errors, restarts (I67) and the delivery queue. Reloads every
// 10 seconds while it is open.
const refreshMs = 10000;

const system = useSystemStore();
// A failed load keeps the last report; the banner reports an unreachable API.
const { health, loading, error: loadError, logs } = storeToRefs(system);
const now = ref(Date.now());
let timer: ReturnType<typeof setInterval> | undefined;

const summary = computed(() => health.value ? healthSummary(health.value) : null);

// The restart waiting for confirmation.
const restart = ref<{ title: string; nodeId: string; deviceId?: string } | null>(null);
const restartSent = ref<string | null>(null);

function askNodeRestart(node: NodeHealth) {
  restart.value = { title: `Restart node ${node.name || node.id}?`, nodeId: node.id };
}

function askDeviceRestart(node: NodeHealth, device: DeviceHealth) {
  restart.value = { title: `Restart ${device.name || device.id} on ${node.name || node.id}?`, nodeId: node.id, deviceId: device.id };
}

async function confirmRestart() {
  const request = restart.value;
  restart.value = null;
  if (!request || !await system.restart(request.nodeId, request.deviceId))
    return;
  restartSent.value = request.deviceId ? 'Restart of the device requested.' : 'Restart of the node requested.';
  await load();
}

async function load() {
  await system.load();
  now.value = Date.now();
}

onMounted(() => {
  load();
  timer = setInterval(load, refreshMs);
});

onUnmounted(() => {
  if (timer)
    clearInterval(timer);
});

function time(value: string | null | undefined): string {
  return value ? new Date(value).toLocaleString() : '';
}
</script>

<template>
  <v-container fluid>
    <v-row>
      <v-col cols="12" md="6">
        <v-card>
          <v-card-title class="text-body-large">This browser</v-card-title>
          <v-card-text>
            <div>
              <v-icon :color="connection.mqttConnected ? 'green' : 'red'" class="me-1" :icon="connection.mqttConnected ? 'mdi-sync' : 'mdi-sync-off'"></v-icon>
              Live updates: {{ connection.mqttConnected ? 'connected' : 'disconnected' }}
            </div>
            <div>
              <v-icon :color="connection.apiReachable ? 'green' : 'red'" class="me-1" :icon="connection.apiReachable ? 'mdi-cloud-check-outline' : 'mdi-cloud-off-outline'"></v-icon>
              Orchestrator API: {{ connection.apiReachable ? 'answers' : 'no answer' }}{{ connection.apiError && !connection.apiReachable ? ': ' + connection.apiError : '' }}
            </div>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" md="6">
        <v-card>
          <v-card-title class="text-body-large">
            Orchestrator
            <v-chip v-if="health" size="small" label :color="checkColor(health.orchestrator.status)" class="ms-2">{{ health.orchestrator.status }}</v-chip>
            <v-btn icon="mdi-refresh" variant="text" size="small" class="float-right" :loading="loading" @click="load()" />
          </v-card-title>
          <v-card-text v-if="health">
            <div>Version {{ health.orchestrator.version ?? 'unknown' }}, running for {{ formatDuration(now - Date.parse(health.orchestrator.started)) }} (since {{ time(health.orchestrator.started) }})</div>
            <div class="mt-2">
              <v-chip v-for="check in health.orchestrator.checks" :key="check.name" size="small" label :color="checkColor(check.status)" class="me-2 mb-1" :title="check.description ?? ''">
                {{ check.name }}: {{ check.description ?? check.status }}
              </v-chip>
            </div>
            <div v-if="summary" class="mt-2">
              {{ summary.online }} of {{ summary.nodes }} online, {{ summary.deviceErrors }} device(s) in error, {{ summary.attention }} need attention.
              Report at {{ time(health.generatedAt) }}.
            </div>
          </v-card-text>
          <v-card-text v-else-if="!loadError">Loading…</v-card-text>
          <v-card-text v-if="loadError" class="text-error">Could not load the health report: {{ loadError }}</v-card-text>
        </v-card>
      </v-col>
    </v-row>
    <v-row v-if="health">
      <v-col cols="12">
        <v-card>
          <v-card-title class="text-body-large">Failures and recoveries</v-card-title>
          <v-card-text>
            <DeviceEventList :events="health.events ?? []" />
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12">
        <div class="text-body-large mb-2">Nodes, connectors and workflow engines</div>
        <NodeHealthList :nodes="health.nodes" :started="health.orchestrator.started" :now="now" :logs="logs"
          @restart-node="askNodeRestart" @restart-device="askDeviceRestart" @load-logs="system.loadLogs" />
      </v-col>
      <v-col cols="12">
        <v-card>
          <v-card-title class="text-body-large">Orchestrator warnings and errors</v-card-title>
          <v-card-text>
            <ServiceLogList :entries="logs['']" @load="system.loadLogs()" />
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12">
        <v-card>
          <v-card-title class="text-body-large">Delivery queue</v-card-title>
          <v-card-text>
            <OutboxSummaryPanel :outbox="health.outbox" />
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
    <v-dialog :model-value="restart !== null" width="420" @update:model-value="restart = null">
      <v-card :title="restart?.title">
        <v-card-text>
          {{ restart?.deviceId ? 'The device stops and starts again with its configuration.'
            : 'The node stops; its container starts it again. Its devices are unavailable for a moment.' }}
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="restart = null">Cancel</v-btn>
          <v-btn variant="text" color="error" @click="confirmRestart">Restart</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <v-snackbar :model-value="restartSent !== null" :timeout="4000" @update:model-value="restartSent = null">
      {{ restartSent }}
    </v-snackbar>
  </v-container>
</template>
