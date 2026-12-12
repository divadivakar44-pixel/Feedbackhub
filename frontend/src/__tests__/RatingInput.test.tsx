import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RatingInput } from '../components/reviews/RatingInput';
import { renderWithProviders } from './testUtils';

describe('RatingInput', () => {
  it('renders five stars by default inside a labelled radiogroup', () => {
    renderWithProviders(<RatingInput value={null} onChange={vi.fn()} label="Rate us" />);
    expect(screen.getByRole('radiogroup', { name: 'Rate us' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(5);
  });

  it('respects a custom max', () => {
    renderWithProviders(<RatingInput value={null} onChange={vi.fn()} label="Rate" max={3} />);
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });

  it('calls onChange with the clicked star number', () => {
    const onChange = vi.fn();
    renderWithProviders(<RatingInput value={null} onChange={onChange} label="Rate us" />);
    fireEvent.click(screen.getByRole('radio', { name: '4 of 5 stars' }));
    expect(onChange).toHaveBeenCalledWith(4);
  });

  it('marks only the selected star as checked', () => {
    renderWithProviders(<RatingInput value={2} onChange={vi.fn()} label="Rate us" />);
    expect(screen.getByRole('radio', { name: '2 of 5 stars' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: '3 of 5 stars' })).toHaveAttribute('aria-checked', 'false');
  });
});
