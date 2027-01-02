import { expect, test } from '@playwright/test';
import { deliveryContainer, getSessionState, openDeliverRoute } from './test-helpers';

/**
 * hotspot draws its shapes on a canvas that assistive technology skips, so a screen reader works the
 * hidden button of each shape. Activating one, such as with VoiceOver's double-tap on an iPad, sends
 * the button a click with no key press; `dispatchEvent` sends the same.
 */
test('hotspot: a screen reader click on a shape button selects it, and a second clears it', async ({
  page,
}) => {
  await openDeliverRoute(page, 'hotspot');
  const shape = deliveryContainer(page).getByRole('button', { name: /^Hotspot 1 of / });
  const answers = async () => (await getSessionState(page))?.answers?.length ?? 0;
  await expect(shape).toHaveAttribute('aria-pressed', 'false');

  await shape.dispatchEvent('click');
  await expect(shape).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(answers).toBe(1);

  await shape.dispatchEvent('click');
  await expect(shape).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(answers).toBe(0);
});

/**
 * Before the click, iOS VoiceOver sends a touch to whatever is drawn at the button's centre, and sends
 * no click if that touch is cancelled. The canvas cancels a touch on a shape and toggles that shape.
 */
test('hotspot: no shape button lies over the canvas, where a shape could take its touch', async ({
  page,
}) => {
  await openDeliverRoute(page, 'hotspot');
  const shapes = deliveryContainer(page).getByRole('button', { name: /^Hotspot \d+ of / });
  await expect(shapes.first()).toBeAttached();
  await shapes.first().scrollIntoViewIfNeeded();

  const drawnAtCentres = await shapes.evaluateAll((buttons) =>
    buttons.map((button) => {
      const { x, y, width, height } = button.getBoundingClientRect();
      const root = button.getRootNode() as Document | ShadowRoot;
      return root.elementFromPoint(x + width / 2, y + height / 2)?.tagName ?? 'nothing';
    })
  );
  expect(drawnAtCentres.length).toBeGreaterThan(0);
  for (const tag of drawnAtCentres) {
    expect(tag).toBe('DIV');
  }
});
