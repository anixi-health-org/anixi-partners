import { render } from '@testing-library/react';
import axe from 'axe-core';

it('has no serious accessibility violations on a metric region', async () => {
  const view = render(
    <section aria-label="Programme results">
      <h2>Glucose in range</h2>
    </section>,
  );
  const result = await axe.run(view.container);
  const serious = result.violations.filter((item) => item.impact === 'serious' || item.impact === 'critical');
  expect(serious).toEqual([]);
});
