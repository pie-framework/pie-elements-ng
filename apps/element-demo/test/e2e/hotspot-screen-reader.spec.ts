import { expect, test } from '@playwright/test';
import { deliveryContainer, getSessionState, openDeliverRoute } from './test-helpers';

/**
 * hotspot draws its shapes on a canvas that assistive technology skips, so a screen reader works the
 * hidden button of each shape. Activating one, such as with VoiceOver's double-tap on an iPad, sends
 * the button a click with no key press and no touch on the canvas; `dispatchEvent` sends the same.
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
