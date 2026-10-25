import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MetricTile } from './Metric';

describe('MetricTile', () => {
  it('renders a suppressed value as hidden with an explanation on focus', async () => {
    render(<MetricTile label="Glucose in range" cell={{ value: null, suppressed: true, basedOn: null }} format="rate" minCohortSize={10} />);
    expect(screen.getByText('Hidden (fewer than 10 people)')).toBeInTheDocument();
    expect(screen.queryByText('0%')).not.toBeInTheDocument();
    const trigger = screen.getByRole('button');
    await userEvent.tab();
    expect(trigger).toHaveFocus();
    expect(screen.getByRole('tooltip')).toHaveTextContent(/fewer than 10 people/);
  });

  it('renders visible rates with their base', () => {
    render(<MetricTile label="BP controlled" cell={{ value: 66.7, suppressed: false, basedOn: 12 }} format="rate" minCohortSize={10} />);
    expect(screen.getByText('66.7%')).toBeInTheDocument();
    expect(screen.getByText('Based on 12 people')).toBeInTheDocument();
  });
});
