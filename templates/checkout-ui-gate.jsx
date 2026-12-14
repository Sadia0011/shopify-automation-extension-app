// Checkout UI extension gate (Preact, @shopify/ui-extensions 2026.x).
// Based on BOD-398 / BOD-701 Checkout.jsx. Keys must match the A/B test code exactly.
import '@shopify/ui-extensions/preact';
import {render} from 'preact';
import {useAttributes} from '@shopify/ui-extensions/checkout/preact';

const ATTR = '_ticket'; // e.g. '_bod-398' - same string as in the A/B test
const DEVICE_ATTR = `${ATTR}_device_type`;

const desktopImage = 'DESKTOP_IMAGE_URL';
const mobileImage = 'MOBILE_IMAGE_URL';

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  // All hooks first, before any early return.
  const attributes = useAttributes() ?? [];
  const get = (key) => attributes.find((attr) => attr.key === key)?.value;

  // No attribute -> not in the variation -> render nothing.
  if (get(ATTR) !== 'true') return null;

  const isMobile = get(DEVICE_ATTR) === 'mobile';

  return (
    <s-query-container>
      <s-stack justifyContent="center" alignItems="center" paddingBlockStart="base">
        <s-image
          src={isMobile ? mobileImage : desktopImage}
          inlineSize="fill"
          aspectRatio={isMobile ? 'MOBILE_W/H' : 'DESKTOP_W/H'}
          objectFit="contain"
          alt="ALT TEXT"
        />
      </s-stack>
    </s-query-container>
  );
}
