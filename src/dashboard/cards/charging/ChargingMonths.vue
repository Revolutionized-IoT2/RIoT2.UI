<script setup lang="ts">
import { formatNumber } from '../../sdk';
import { monthTitle, sessionTime, type ChargingMonthRows, type ChargingSession } from './charging';

defineProps<{
  months: ChargingMonthRows[];
  canMark: boolean;
  canCreate: boolean;
  documentUrl: (name: string) => string | undefined;
}>();

const emit = defineEmits<{ toggle: [ChargingSession], create: [month: string, index: number] }>();

const kwh = (value: number) => formatNumber(value, 1);
const money = (value: number) => formatNumber(value, 2);
</script>

<template>
  <div class="charging-months">
    <div class="charging">
      <section v-for="(month, index) in months" :key="month.month" class="charging__month">
        <header class="charging__header">
          <span class="charging__title">{{ monthTitle(month.month) }}</span>
          <span class="charging__total">
            {{ kwh(month.businessEnergy) }} kWh · {{ money(month.businessCost) }} {{ month.costUnit }}
            <span class="charging__label">business</span>
          </span>
        </header>
        <ul class="charging__sessions">
          <li v-for="session in month.rows" :key="session.id" class="charging__session" :class="{ 'charging__session--open': session.open }">
            <span class="charging__time">
              <v-icon v-if="session.open" size="small" color="primary" icon="mdi-ev-plug-type2" title="Charging" />
              {{ sessionTime(session) }}
            </span>
            <span class="charging__energy">{{ kwh(session.energy) }} kWh</span>
            <span class="charging__cost">
              {{ money(session.cost) }} {{ session.costUnit }}
              <v-icon v-if="!session.open && !session.complete" size="x-small" color="warning" icon="mdi-alert-outline" title="Some quarter-hours have no price yet" />
              <v-icon v-if="session.estimated" size="x-small" icon="mdi-approximately-equal" title="Estimated: the charger wasn't read for a while" />
            </span>
            <v-chip
              class="charging__use" size="small" label
              :color="session.use === 'business' ? 'primary' : undefined"
              :variant="session.use === 'business' ? 'flat' : 'outlined'"
              :disabled="!canMark"
              :title="canMark ? 'Mark business or private' : 'Bind the mark charging session command to change it'"
              @click.stop="emit('toggle', session)">
              {{ session.use === 'business' ? 'Business' : 'Private' }}
            </v-chip>
          </li>
          <li v-if="month.sessions.length === 0" class="charging__none">No sessions</li>
        </ul>
        <footer class="charging__files">
          <template v-for="name in month.documents" :key="name">
            <a v-if="documentUrl(name)" class="charging__file" :href="documentUrl(name)" :download="name">
              <v-icon size="small" :icon="name.endsWith('.pdf') ? 'mdi-file-pdf-box' : 'mdi-file-delimited-outline'" />
              {{ name.endsWith('.pdf') ? 'PDF' : 'CSV' }}
            </a>
            <span v-else class="charging__file">{{ name.endsWith('.pdf') ? 'PDF' : 'CSV' }}</span>
          </template>
          <v-btn v-if="canCreate" size="small" variant="text" prepend-icon="mdi-file-refresh-outline" class="charging__create" @click.stop="emit('create', month.month, index)">
            {{ month.documents.length > 0 ? 'Update report' : 'Create report' }}
          </v-btn>
        </footer>
      </section>
    </div>
  </div>
</template>

<style scoped>
/* The narrow layout follows the list's own width, in the card and in the dialog alike. */
.charging-months {
  container-type: inline-size;
}

.charging {
  display: flex;
  flex-direction: column;
  gap: 16px;
  font-size: 0.9rem;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
}

.charging__month + .charging__month {
  padding-top: 14px;
  border-top: 1px solid color-mix(in srgb, rgb(var(--v-theme-outline-variant)) 55%, transparent);
}

.charging__header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 12px;
}

.charging__title {
  font-weight: 600;
}

.charging__total {
  font-size: 0.85rem;
}

.charging__label,
.charging__none,
.charging__time {
  opacity: 0.7;
}

.charging__sessions {
  list-style: none;
  margin: 6px 0 0;
  padding: 0;
}

.charging__session {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto auto;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
}

.charging__session + .charging__session {
  border-top: 1px solid color-mix(in srgb, rgb(var(--v-theme-outline-variant)) 40%, transparent);
}

.charging__time {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  font-size: 0.82rem;
}

.charging__session--open .charging__time {
  opacity: 1;
}

.charging__energy,
.charging__cost {
  font-weight: 500;
  text-align: right;
  white-space: nowrap;
}

.charging__cost {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 3px;
}

.charging__none {
  padding: 6px 0;
  font-size: 0.85rem;
}

.charging__files {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 12px;
  margin-top: 8px;
}

.charging__file {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 0.85rem;
  color: rgb(var(--v-theme-primary));
  text-decoration: none;
}

.charging__create {
  margin-left: auto;
}

.charging__use {
  min-width: 76px;
  justify-content: center;
}

@container (max-width: 480px) {
  .charging__header {
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
  }

  .charging__session {
    grid-template-columns: auto auto 1fr;
    row-gap: 4px;
    column-gap: 8px;
    padding: 8px 0;
  }

  .charging__time {
    grid-column: 1 / -1;
  }

  .charging__energy,
  .charging__cost {
    text-align: left;
  }

  .charging__cost {
    justify-content: flex-start;
  }

  .charging__cost::before {
    content: '·';
    margin-inline-end: 5px;
    opacity: 0.5;
  }

  .charging__use {
    justify-self: end;
  }
}
</style>
