import { act } from 'react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import MathInlineConfigure from '../index.js';
import type { MathInlineConfiguration } from '../../types.js';

const TAG = 'math-inline-configure-by-value-test';
const LABEL = 'Compare Numbers By Value';

describe('authoring: Compare Numbers By Value checkbox', () => {
  beforeAll(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    customElements.define(TAG, MathInlineConfigure);
  });

  afterEach(async () => {
    await act(async () => document.body.replaceChildren());
  });

  const renderLabels = async (configuration?: MathInlineConfiguration) => {
    const el = document.createElement(TAG) as MathInlineConfigure;

    await act(async () => {
      document.body.append(el);
      el.model = {
        id: '1',
        element: TAG,
        responseType: 'Advanced Multi',
        responses: [{ id: '1', answer: '6', validation: 'literal', alternates: {} }],
      } as any;
      if (configuration) el.configuration = configuration;
    });

    return Array.from(el.querySelectorAll('label'), (label) => label.textContent?.trim());
  };

  it('is hidden by default, beside the other literal options', async () => {
    const labels = await renderLabels();

    expect(labels).toContain('Allow Trailing Zeros');
    expect(labels).toContain('Ignore Order');
    expect(labels).not.toContain(LABEL);
  });

  it('stays hidden when the host configuration does not mention it', async () => {
    expect(await renderLabels({ partialScoring: { settings: true } } as any)).not.toContain(LABEL);
  });

  it('shows when the host enables it', async () => {
    expect(await renderLabels({ compareNumbersByValue: { enabled: true } } as any)).toContain(LABEL);
  });

  it('keeps a label the host sets', async () => {
    const labels = await renderLabels({ compareNumbersByValue: { enabled: true, label: 'Equal value' } } as any);

    expect(labels).toContain('Equal value');
    expect(labels).not.toContain(LABEL);
  });
});
