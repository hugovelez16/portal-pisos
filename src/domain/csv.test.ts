import { describe, expect, it } from "vitest";
import { BOM, centsToCsvAmount, csvCell, toCsv } from "./csv";

// R-MOV-32
describe("centsToCsvAmount", () => {
  it("usa coma decimal y dos decimales, sin separador de miles", () => {
    expect(centsToCsvAmount(123450)).toBe("1234,50");
    expect(centsToCsvAmount(5)).toBe("0,05");
    expect(centsToCsvAmount(100)).toBe("1,00");
    expect(centsToCsvAmount(123456789)).toBe("1234567,89");
  });
});

// R-MOV-32
describe("csvCell", () => {
  it("deja intacto el texto simple", () => {
    expect(csvCell("Piso Centro")).toBe("Piso Centro");
    expect(csvCell("")).toBe("");
    expect(csvCell(null)).toBe("");
  });

  it("entrecomilla y duplica comillas con ; comillas o saltos de linea", () => {
    expect(csvCell("a;b")).toBe('"a;b"');
    expect(csvCell('di "hola"')).toBe('"di ""hola"""');
    expect(csvCell("a\nb")).toBe('"a\nb"');
    expect(csvCell("a\r\nb")).toBe('"a\r\nb"');
  });

  it("neutraliza formulas con un apostrofo inicial", () => {
    expect(csvCell("=1+1")).toBe("'=1+1");
    expect(csvCell("+34600000000")).toBe("'+34600000000");
    expect(csvCell("-5")).toBe("'-5");
    expect(csvCell("@SUMA(A1)")).toBe("'@SUMA(A1)");
    expect(csvCell("\tx")).toBe("'\tx");
    expect(csvCell("\rx")).toBe("\"'\rx\"");
  });

  it("neutraliza y escapa a la vez", () => {
    expect(csvCell('=HYPERLINK("x";"y")')).toBe('"\'=HYPERLINK(""x"";""y"")"');
  });

  it("no toca los importes ya formateados", () => {
    expect(csvCell("1234,50", { raw: true })).toBe("1234,50");
    expect(csvCell("-1234,50", { raw: true })).toBe("-1234,50");
  });
});

// R-MOV-32
describe("toCsv", () => {
  it("empieza con BOM, separa con ; y termina cada fila con CRLF", () => {
    const csv = toCsv(["a", "b"], [["1", "x;y"]]);
    expect(csv).toBe(`${BOM}a;b\r\n1;"x;y"\r\n`);
    expect(csv.startsWith("﻿")).toBe(true);
  });

  it("sin filas devuelve solo la cabecera", () => {
    expect(toCsv(["a"], [])).toBe(`${BOM}a\r\n`);
  });

  it("las celdas marcadas como raw no se neutralizan", () => {
    expect(toCsv(["n"], [[{ raw: "-1,00" }]])).toBe(`${BOM}n\r\n-1,00\r\n`);
  });
});
