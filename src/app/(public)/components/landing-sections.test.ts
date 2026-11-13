import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  CallToAction,
  Faq,
  Features,
  Hero,
  HowItWorks,
  LandingFooter,
  LandingHeader,
  Privacy,
} from "./landing-sections";

const html = renderToStaticMarkup(
  createElement(
    Fragment,
    null,
    ...[LandingHeader, Hero, HowItWorks, Features, Privacy, Faq, CallToAction, LandingFooter].map((section) =>
      createElement(section),
    ),
  ),
);
const imgs = [...html.matchAll(/<img [^>]*>/g)].map((match) => match[0]);
const anchors = [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g)].map((m) => ({
  href: m[1]!,
  text: m[2]!.replace(/<[^>]+>/g, "").trim(),
}));

describe("landing (#180, propuesta A)", () => {
  it('el CTA principal "Crear cuenta gratis" lleva a /registro en cabecera, hero y banda final', () => {
    const ctas = anchors.filter((a) => a.text === "Crear cuenta gratis");
    expect(ctas).toHaveLength(3);
    for (const cta of ctas) expect(cta.href).toBe("/registro");
  });

  it('"Entrar" y "Ya tengo cuenta" son enlaces secundarios a /login', () => {
    expect(anchors.filter((a) => a.text === "Entrar").map((a) => a.href)).toEqual(["/login"]);
    expect(anchors.filter((a) => a.text === "Ya tengo cuenta").every((a) => a.href === "/login")).toBe(true);
  });

  it("cuenta los 3 pasos y las 4 funciones, con los recurrentes y los avisos", () => {
    expect(html.match(/<li [^>]*data-paso/g)).toHaveLength(3);
    expect(html.match(/<article/g)).toHaveLength(4);
    expect(html).toContain("Apuntes recurrentes");
    expect(html).toContain("Avisos de vencimiento");
  });

  it("las preguntas frecuentes usan <details> nativo", () => {
    expect(html.match(/<details/g)!.length).toBeGreaterThanOrEqual(3);
    for (const q of ["¿Es gratis?", "¿Quién ve mis datos?", "¿Puedo exportar mis datos?"]) expect(html).toContain(q);
  });

  it("solo promete gratis: sin tarjeta ni para siempre", () => {
    expect(html).not.toMatch(/sin tarjeta|para siempre/i);
  });

  it("solo la imagen principal del hero se carga con prioridad; todas tienen texto alternativo", () => {
    expect(imgs.length).toBeGreaterThanOrEqual(6);
    expect(imgs.filter((img) => !img.includes('loading="lazy"'))).toHaveLength(1);
    expect(imgs.filter((img) => !img.includes('loading="lazy"'))[0]).toContain("%2Flanding%2Fpanel.webp");
    for (const img of imgs) expect(img).toMatch(/alt="[^"]{20,}"/);
  });
});
