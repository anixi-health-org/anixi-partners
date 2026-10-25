import { describe, expect, it } from 'vitest';
import { formatMetric, hiddenLabel, isVisible } from './suppression';

describe('formatMetric', () => {
  it('never shows a suppressed cell as zero', () => {
    const shown = formatMetric({ value: null, suppressed: true }, 'count', 10);
    expect(shown.hidden).toBe(true);
    expect(shown.text).toBe('Hidden (fewer than 10 people)');
    expect(shown.text).not.toMatch(/^0/);
    expect(shown.hint).toMatch(/fewer than 10 people/);
  });

  it('treats a missing section as hidden too', () => {
    expect(formatMetric(undefined, 'rate', 7).text).toBe(hiddenLabel(7));
    expect(formatMetric(null, 'rate', 7).hidden).toBe(true);
  });

  it('shows a real zero as zero', () => {
    expect(formatMetric({ value: 0, suppressed: false }, 'count', 10)).toMatchObject({ text: '0', hidden: false });
  });

  it('formats rates with the group they are based on', () => {
    const shown = formatMetric({ value: 66.7, suppressed: false, basedOn: 12 }, 'rate', 10);
    expect(shown.text).toBe('66.7%');
    expect(shown.hint).toBe('Based on 12 people');
    expect(formatMetric({ value: 100, suppressed: false, basedOn: 12 }, 'rate', 10).text).toBe('100%');
  });

  it('names what a dose-level rate is based on', () => {
    expect(formatMetric({ value: 85.7, suppressed: false, basedOn: 84 }, 'rate', 10, 'doses').hint).toBe('Based on 84 doses');
  });

  it('formats counts with South African grouping', () => {
    expect(formatMetric({ value: 1200, suppressed: false }, 'count', 10).text.replace(/\s/g, ' ')).toBe('1 200');
  });

  it('isVisible only accepts real numbers', () => {
    expect(isVisible({ value: 3, suppressed: false })).toBe(true);
    expect(isVisible({ value: null, suppressed: true })).toBe(false);
    expect(isVisible(null)).toBe(false);
  });
});
