import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { model as buildViewModel } from '../../controller/index.js';
import type { PlacementOrderingModel } from '../../types.js';
import PlacementOrderingComponent from '../../delivery/placement-ordering.js';
import defaults from '../defaults.js';
import { Design, type AuthorModel } from '../design.js';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

// TipTap puts its editor on the element it edits.
type EditorElement = HTMLElement & { editor: { commands: { insertContent: (content: string) => boolean } } };

// placement-ordering.tsx is untyped, so its class declares no props.
const StudentView = PlacementOrderingComponent as unknown as React.ComponentType<{
  model: object;
  session: object;
  onSessionChange: () => void;
}>;

describe('placement-ordering author labels', () => {
  it.each([
    { field: 'choiceLabel', name: 'Choice label', placementArea: false },
    { field: 'targetLabel', name: 'Target label', placementArea: true },
  ] as const)('saves the text typed as the $name, and shows it in the student view', async ({ field, name, placementArea }) => {
    const onModelChanged = vi.fn<(model: AuthorModel) => void>();
    const model: AuthorModel = {
      ...defaults.model,
      choices: [{ id: 'c1', label: 'Blueberry' }],
      correctResponse: [{ id: 'c1', weight: 0 }],
      feedback: {},
      placementArea,
    };

    const author = render(
      <Design
        model={model}
        configuration={{ ...defaults.configuration, settingsPanelDisabled: true }}
        onModelChanged={onModelChanged}
      />,
    );

    const textbox = (await screen.findByRole('textbox', { name })) as EditorElement;

    act(() => {
      textbox.editor.commands.insertContent('Fruits');
    });
    // The editor saves when it loses focus.
    fireEvent.blur(textbox);

    await waitFor(() => expect(onModelChanged).toHaveBeenCalled());

    const saved = onModelChanged.mock.lastCall?.[0] as AuthorModel;
    expect(saved[field]).toContain('Fruits');

    const view = await buildViewModel(saved as PlacementOrderingModel, {}, { mode: 'gather', role: 'student' });
    author.unmount();
    render(<StudentView model={view} session={{}} onSessionChange={() => {}} />);

    expect(screen.getByText('Fruits')).toBeInTheDocument();
  });
});
