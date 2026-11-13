import { describe, expect, it } from "vitest";
import { buildCsp, generateNonce } from "./csp";

function directive(csp: string, name: string): string | undefined {
  return csp
    .split(";")
    .map((d) => d.trim())
    .find((d) => d === name || d.startsWith(`${name} `));
}

describe("generateNonce", () => {
  it("genera nonces distintos en base64", () => {
    const a = generateNonce();
    const b = generateNonce();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9+/]+=*$/);
    expect(a.length).toBeGreaterThanOrEqual(22);
  });
});

describe("buildCsp", () => {
  const csp = buildCsp("abc123", false);

  it("incluye las directivas estrictas con el nonce", () => {
    expect(directive(csp, "default-src")).toBe("default-src 'self'");
    expect(directive(csp, "script-src")).toBe("script-src 'self' 'nonce-abc123' 'strict-dynamic' https://eu-assets.i.posthog.com");
    expect(directive(csp, "object-src")).toBe("object-src 'none'");
    expect(directive(csp, "base-uri")).toBe("base-uri 'self'");
    expect(directive(csp, "form-action")).toBe("form-action 'self'");
    expect(directive(csp, "frame-ancestors")).toBe("frame-ancestors 'none'");
  });

  it("cubre estilos, fuentes, imagenes y conexiones", () => {
    expect(directive(csp, "style-src")).toBe("style-src 'self' 'nonce-abc123'");
    expect(directive(csp, "style-src-attr")).toBe("style-src-attr 'unsafe-inline'");
    expect(directive(csp, "font-src")).toBe("font-src 'self'");
    expect(directive(csp, "img-src")).toBe("img-src 'self' blob: data:");
    expect(directive(csp, "connect-src")).toBe("connect-src 'self' https://eu.i.posthog.com https://eu-assets.i.posthog.com");
  });

  it("abre solo los hosts UE de PostHog, sin comodines", () => {
    expect(csp).toContain("https://eu.i.posthog.com");
    expect(csp).not.toMatch(/\*|https:(?!\/\/)/);
    expect(directive(csp, "default-src")).toBe("default-src 'self'");
  });

  it("no permite unsafe-eval ni unsafe-inline en scripts en produccion", () => {
    expect(directive(csp, "script-src")).not.toContain("unsafe");
    expect(csp).not.toContain("unsafe-eval");
  });

  it("permite unsafe-eval solo en desarrollo", () => {
    expect(directive(buildCsp("abc123", true), "script-src")).toContain("'unsafe-eval'");
  });

  it("es una sola linea sin saltos", () => {
    expect(csp).not.toMatch(/[\n\r]/);
  });
});
