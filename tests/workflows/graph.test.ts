// The designer's input language: a new RIoT selector opens with its picker (Literal), although Elsa declares
// JavaScript as its default syntax; a stored expression keeps its language.
import { expect, test } from 'vitest';
import { inputLanguage, SelectorHint, type ActivityModel } from '@/composables/workflowGraph';
import type { WorkflowInputDefinition } from '@/models/workflow';

const input = (key: string, uiHint: string | null): WorkflowInputDefinition => ({
  key, displayName: null, description: null, category: null, typeName: 'Object', uiHint, isWrapped: true,
  defaultSyntax: 'JavaScript', defaultValue: null, isReadOnly: null, options: null
});
const trigger: ActivityModel = { id: 'rIoTTrigger', type: 'RIoT2.RIoTTrigger' };

test('an unset selector opens with its picker', () => {
  expect(inputLanguage(trigger, input('selectedTrigger', SelectorHint))).toBe('Literal');
});

test('a selector set to an expression keeps its language', () => {
  const activity = { ...trigger, selectedTrigger: { typeName: 'Object', expression: { type: 'JavaScript', value: 'return x;' } } };
  expect(inputLanguage(activity, input('selectedTrigger', SelectorHint))).toBe('JavaScript');
});

test('an unset input without a picker takes the default syntax', () => {
  expect(inputLanguage(trigger, input('data', null))).toBe('JavaScript');
});
