import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { GoogleLogo } from "./google";

describe("GoogleLogo", () => {
  it("is decorative and keeps the four official colors", () => {
    const html = renderToStaticMarkup(createElement(GoogleLogo));
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('focusable="false"');
    for (const color of ["#4285F4", "#EA4335", "#FBBC05", "#34A853"]) {
      expect(html).toContain(color);
    }
  });
});
