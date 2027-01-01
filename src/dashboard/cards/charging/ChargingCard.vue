<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useDisplay } from 'vuetify';
import CardShell from '../../components/CardShell.vue';
import { useCardSettings, useCommand, useElement, type CardProps } from '../../sdk';
import { Constants } from '@/models/constants';
import { useOrchestratorStore } from '@/stores/orchestratorStore';
import ChargingMonths from './ChargingMonths.vue';
import { listSessions, readMonths, type ChargingSession, type SessionUse } from './charging';
import type { ChargingSettings } from './index';

const props = defineProps<CardProps>();
const settings = useCardSettings<ChargingSettings>(props);
const sessions = useElement(props, 'sessions');
const report = useElement(props, 'report');
const { send } = useCommand(props);
const orchestrator = useOrchestratorStore();
const { xs } = useDisplay();

// A mark shows at once; the next sessions report confirms it.
const marked = ref<Record<string, SessionUse>>({});
watch(() => sessions.value.updated?.getTime(), () => { marked.value = {}; });

const months = computed(() => readMonths(sessions.value.value, marked.value).map(month => ({
  ...month,
  sessions: settings.value.showPrivate ? month.sessions : month.sessions.filter(s => s.use === 'business'),
})));
const limit = computed(() => Math.max(1, Math.trunc(settings.value.sessionCount ?? 3) || 3));
const total = computed(() => months.value.reduce((sum, month) => sum + month.sessions.length, 0));
const latest = computed(() => listSessions(months.value, limit.value));
const all = computed(() => listSessions(months.value));
const showAll = ref(false);

const canMark = computed(() => sessions.value.element?.commandTemplate != null);
const canCreate = computed(() => report.value.element?.commandTemplate != null);
const nodeId = computed(() => {
  const template = sessions.value.element?.reportTemplate as { nodeId?: string } | undefined;
  return template?.nodeId || '';
});

function toggle(session: ChargingSession) {
  if (!canMark.value)
    return;
  const use: SessionUse = session.use === 'business' ? 'private' : 'business';
  marked.value = { ...marked.value, [session.id]: use };
  send(sessions.value.element, { id: session.id, use });
}

function create(month: string, index: number) {
  send(report.value.element, index === 0 ? 'current' : month);
}

function documentUrl(name: string): string | undefined {
  if (nodeId.value === '')
    return undefined;
  return orchestrator.baseUrl + Constants.urlNodeDocument
    .replace('{id}', encodeURIComponent(nodeId.value))
    .replace('{name}', encodeURIComponent(name));
}

const state = computed(() => !sessions.value.bound ? 'unbound' : months.value.length > 0 ? 'ready' : 'waiting');
const title = computed(() => props.card.name || 'Charging sessions');
const icon = computed(() => props.card.icon || 'mdi-ev-station');
</script>

<template>
  <CardShell :title="title" :subtitle="card.description" :icon="icon" :state="state" :updated="state === 'ready' ? sessions.updated : undefined">
    <ChargingMonths :months="latest" :can-mark="canMark" :can-create="canCreate" :document-url="documentUrl" @toggle="toggle" @create="create" />
    <v-btn v-if="total > limit" variant="tonal" size="small" block class="charging__all" append-icon="mdi-chevron-right" @click.stop="showAll = true">
      All sessions ({{ total }})
    </v-btn>

    <v-dialog v-model="showAll" :fullscreen="xs" max-width="640" scrollable>
      <v-card class="charging__dialog">
        <v-card-title class="d-flex align-center justify-space-between">
          <span>{{ title }}</span>
          <v-btn icon="mdi-close" variant="text" size="small" aria-label="Close" @click="showAll = false" />
        </v-card-title>
        <v-card-text>
          <ChargingMonths :months="all" :can-mark="canMark" :can-create="canCreate" :document-url="documentUrl" @toggle="toggle" @create="create" />
        </v-card-text>
      </v-card>
    </v-dialog>
  </CardShell>
</template>

<style scoped>
.charging__all {
  margin-top: 12px;
}
</style>
