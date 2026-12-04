import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import AlertDialog from '../src/alert-dialog.js';

describe('AlertDialog', () => {
  it('is an alert dialog named by its title and described by its message', () => {
    render(<AlertDialog open title="Warning" text="You've reached the limit." onClose={() => {}} />);

    const dialog = screen.getByRole('alertdialog', { name: 'Warning' });

    expect(dialog).toHaveAccessibleDescription("You've reached the limit.");
  });

  it('has no description when it has no message', () => {
    render(<AlertDialog open title="Warning" onClose={() => {}} />);

    expect(screen.getByRole('alertdialog', { name: 'Warning' })).not.toHaveAttribute('aria-describedby');
  });
});
