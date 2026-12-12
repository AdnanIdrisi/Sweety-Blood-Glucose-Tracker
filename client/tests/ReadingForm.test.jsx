import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReadingForm from '../src/components/readings/ReadingForm.jsx';
import { getTodayUtcDateString } from '../src/utils/dateUtils.js';

describe('ReadingForm', () => {
  const today = getTodayUtcDateString();

  it('renders date, all four time slots, glucose input, and submit button', () => {
    render(<ReadingForm onSubmit={vi.fn()} />);

    expect(screen.getByLabelText(/date/i)).toHaveValue(today);
    const slotSelect = screen.getByLabelText(/time slot/i);
    expect(slotSelect).toBeInTheDocument();
    expect(slotSelect.options).toHaveLength(4);
    expect(screen.getByLabelText(/glucose \(mg\/dl\)/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save reading/i })).toBeInTheDocument();
  });

  it('shows required validation error when glucose value is empty', async () => {
    const onSubmit = vi.fn();
    render(<ReadingForm onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole('button', { name: /save reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows range validation error for values outside 40–600 or non-integers', async () => {
    const onSubmit = vi.fn();
    render(<ReadingForm onSubmit={onSubmit} />);

    const input = screen.getByLabelText(/glucose \(mg\/dl\)/i);

    await userEvent.type(input, '30');
    await userEvent.click(screen.getByRole('button', { name: /save reading/i }));
    expect(screen.getByRole('alert')).toHaveTextContent('Value must be between 40 and 600 mg/dl.');

    await userEvent.clear(input);
    await userEvent.type(input, '650');
    await userEvent.click(screen.getByRole('button', { name: /save reading/i }));
    expect(screen.getByRole('alert')).toHaveTextContent('Value must be between 40 and 600 mg/dl.');

    await userEvent.clear(input);
    await userEvent.type(input, '110.5');
    await userEvent.click(screen.getByRole('button', { name: /save reading/i }));
    expect(screen.getByRole('alert')).toHaveTextContent('Value must be between 40 and 600 mg/dl.');

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows future date validation error', async () => {
    const onSubmit = vi.fn();
    render(<ReadingForm onSubmit={onSubmit} />);

    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    fireEvent.change(screen.getByLabelText(/date/i), { target: { value: tomorrow } });
    await userEvent.type(screen.getByLabelText(/glucose \(mg\/dl\)/i), '115');
    await userEvent.click(screen.getByRole('button', { name: /save reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('Date cannot be in the future.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits selected date, slot, and integer glucose value', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ReadingForm onSubmit={onSubmit} />);

    await userEvent.selectOptions(screen.getByLabelText(/time slot/i), 'AFTER_LUNCH');
    await userEvent.type(screen.getByLabelText(/glucose \(mg\/dl\)/i), '142');
    await userEvent.click(screen.getByRole('button', { name: /save reading/i }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      date: today,
      slot: 'AFTER_LUNCH',
      value: 142,
    });
  });

  it('displays backend validation error passed via serverError prop', () => {
    render(
      <ReadingForm
        onSubmit={vi.fn()}
        serverError="You already have an After lunch reading for this date."
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'You already have an After lunch reading for this date.'
    );
  });

  it('disables submit button and shows loading label while saving', () => {
    render(<ReadingForm onSubmit={vi.fn()} loading />);

    const button = screen.getByRole('button', { name: /saving.../i });
    expect(button).toBeDisabled();
  });
});
