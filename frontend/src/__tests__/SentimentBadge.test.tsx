import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SentimentBadge } from '../components/sentiment/SentimentBadge';
import { renderWithProviders } from './testUtils';

describe('SentimentBadge', () => {
  it.each(['positive', 'neutral', 'negative'] as const)('renders the %s label', (label) => {
    renderWithProviders(<SentimentBadge label={label} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('shows Pending when no sentiment is available', () => {
    renderWithProviders(<SentimentBadge label={null} />);
    expect(screen.getByText('Pending')).toBeInTheDocument();
  });
});
