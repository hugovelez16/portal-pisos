import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const config = [
  ...coreWebVitals,
  ...typescript,
  {
    ignores: [".next/**", "docs/**", "tests/estructura/**", "tests/hooks/**", ".claude/**", ".githooks/**", ".superpowers/**", "node_modules/**", "coverage/**", "playwright-report/**", "next-env.d.ts"],
  },
];

export default config;
