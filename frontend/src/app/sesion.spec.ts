import { TestBed } from "@angular/core/testing";
import { FormControl } from "@angular/forms";
import { HttpClient } from "@angular/common/http";
import { strongPassword, message } from "./core";
import { contexto, limpiar, iniciar, miembro, falla } from "../../testing/foro";

describe("Sesión y seguridad", () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(limpiar);
  it("restaura una sesión vigente y permite cerrarla", () => {
    iniciar();
    const { auth, ir } = contexto();
    expect(auth.valid()).toBeTrue();
    expect(auth.user()).toEqual(miembro);
    auth.logout();
    expect(auth.valid()).toBeFalse();
    expect(auth.token()).toBe("");
    expect(ir).toHaveBeenCalledWith("/login");
    expect(sessionStorage.getItem("nexo-session")).toBeNull();
  });
  it("descarta almacenamiento dañado sin impedir el acceso", () => {
    sessionStorage.setItem("nexo-session", "{");
    const { auth } = contexto();
    expect(auth.user()).toBeNull();
    expect(sessionStorage.getItem("nexo-session")).toBeNull();
  });
  it("al vencer una sesión activa borra el usuario y el token", () => {
    iniciar("ADMIN");
    const { auth } = contexto();
    auth.until = Date.now() - 1;
    expect(auth.valid()).toBeFalse();
    expect(auth.isAdmin()).toBeFalse();
    expect(auth.token()).toBe("");
  });
  for (const status of [401, 403]) {
    it(
      "trata un " +
        status +
        " de un recurso protegido según el estado de sesión",
      () => {
        iniciar();
        const { auth, ir, pedir } = contexto();
        let recibido = 0;
        TestBed.inject(HttpClient)
          .get("/api/usuarios/3")
          .subscribe({ error: (e) => (recibido = e.status) });
        const r = pedir("GET", "/api/usuarios/3");
        expect(r.request.headers.get("Authorization")).toBe(
          "Bearer sesion-prueba",
        );
        falla(r, status);
        expect(recibido).toBe(status);
        expect(auth.valid()).toBe(status === 403);
        expect(ir.calls.count()).toBe(status === 401 ? 1 : 0);
      },
    );
  }
  it("un error de login no reenvía credenciales ni activa un bucle de redirección", () => {
    iniciar();
    const { auth, pedir, ir } = contexto();
    auth.login({}).subscribe({ error: (e) => expect(e.status).toBe(401) });
    const r = pedir("POST", "/api/auth/login");
    expect(r.request.headers.has("Authorization")).toBeFalse();
    falla(r, 401);
    expect(ir).not.toHaveBeenCalled();
  });
  for (const [regla, valor, ok] of [
    ["límite inferior", "Ab1!" + "x".repeat(6), true],
    ["límite superior", "Ab1!" + "x".repeat(60), true],
    ["65 caracteres", "Ab1!" + "x".repeat(61), false],
    ["9 caracteres", "Ab1!" + "x".repeat(5), false],
    ["72 bytes", "Ab1!" + "á".repeat(34), true],
    ["más de 72 bytes", "Ab1!" + "á".repeat(35), false],
    ["campo nulo", null, false],
  ] as const)
    it("valida contraseña con " + regla, () => {
      contexto();
      expect(strongPassword(new FormControl(valor)) === null).toBe(ok);
    });
  it("distingue conflictos de red, mensajes API y errores sin detalle", () => {
    contexto();
    expect(message({ status: 0 })).toContain("conectar");
    expect(message({ status: 409, error: { error: "Duplicado" } })).toBe(
      "Duplicado",
    );
    expect(message({ status: 500 })).toContain("completar");
  });
});
