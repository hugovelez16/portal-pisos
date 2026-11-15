import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reportRequestError, type ErrorSink } from "./error-reporting";

const request = { path: "/inmuebles/1?token=abc", method: "POST", headers: { cookie: "secreto" } };
const context = { routerKind: "App Router", routePath: "/inmuebles/[id]", routeType: "action", renderSource: "react-server-components" };

describe("reportRequestError", () => {
  let sink: ErrorSink & { captureException: ReturnType<typeof vi.fn> };
  let log: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    sink = { captureException: vi.fn().mockResolvedValue(undefined) };
    log = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  // Privacidad (#211): solo ruta, metodo y digest; nunca cuerpo, cabeceras ni query
  it("con clave envia la excepcion con ruta, metodo y digest y sin cabeceras ni query", async () => {
    const error = Object.assign(new Error("boom"), { digest: "d123" });
    await reportRequestError(error, request, context, { key: "phc_test", sink });
    expect(sink.captureException).toHaveBeenCalledTimes(1);
    const [sent, , props] = sink.captureException.mock.calls[0]!;
    expect(sent).toBe(error);
    expect(props).toEqual({
      $process_person_profile: false,
      app: "portal-pisos",
      path: "/inmuebles/1",
      route_path: "/inmuebles/[id]",
      route_type: "action",
      method: "POST",
      digest: "d123",
    });
    expect(JSON.stringify(props)).not.toContain("secreto");
    expect(JSON.stringify(props)).not.toContain("token");
  });

  it("escribe [ERROR] en el log aunque no haya clave", async () => {
    await reportRequestError(new Error("boom"), request, context, { key: undefined, sink });
    expect(log).toHaveBeenCalledTimes(1);
    expect(String(log.mock.calls[0]![0])).toContain("[ERROR]");
  });

  it("sin clave no envia nada y no rompe", async () => {
    await expect(reportRequestError(new Error("boom"), request, context, { key: undefined, sink })).resolves.toBeUndefined();
    expect(sink.captureException).not.toHaveBeenCalled();
  });

  it("si el envio falla, no propaga el fallo", async () => {
    sink.captureException.mockRejectedValue(new Error("red caida"));
    await expect(reportRequestError(new Error("boom"), request, context, { key: "phc_test", sink })).resolves.toBeUndefined();
  });

  it("no envia errores de rutas de admin", async () => {
    await reportRequestError(new Error("boom"), { ...request, path: "/admin/usuarios" }, context, { key: "phc_test", sink });
    expect(sink.captureException).not.toHaveBeenCalled();
  });
});
