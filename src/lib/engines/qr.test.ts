import test from "node:test";
import assert from "node:assert/strict";
import { embedLogoInQrSvg } from "./qr";

test("embedLogoInQrSvg adds a centered logo and background plate", () => {
  const svg = '<svg viewBox="0 0 100 100"><path d="M0 0"/></svg>';
  const result = embedLogoInQrSvg(
    svg,
    "data:image/png;base64,abc",
    "#ffffff"
  );

  assert.match(result, /<rect x="36\.00" y="36\.00" width="28\.00"/);
  assert.match(result, /<image href="data:image\/png;base64,abc"/);
  assert.ok(result.indexOf("<image") < result.indexOf("</svg>"));
});

test("embedLogoInQrSvg escapes SVG attribute content", () => {
  const svg = '<svg viewBox="0 0 100 100"></svg>';
  const result = embedLogoInQrSvg(
    svg,
    'data:image/png;base64,a&b"',
    '" onload="alert(1)'
  );

  assert.match(result, /a&amp;b&quot;/);
  assert.match(result, /&quot; onload=&quot;alert\(1\)/);
});

test("embedLogoInQrSvg rejects SVG without usable dimensions", () => {
  assert.throws(
    () => embedLogoInQrSvg("<svg></svg>", "data:image/png;base64,abc", "#fff"),
    /Could not embed/
  );
  assert.throws(
    () =>
      embedLogoInQrSvg(
        '<svg viewBox="0 0 0 0"></svg>',
        "data:image/png;base64,abc",
        "#fff"
      ),
    /dimensions/
  );
});
