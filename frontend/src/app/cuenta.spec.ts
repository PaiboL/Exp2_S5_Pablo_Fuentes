import { TestBed } from "@angular/core/testing";
import { AuthPage } from "./auth.page";
import { ProfilePage } from "./profile.page";
import { contexto, limpiar, miembro, iniciar, falla } from "../../testing/foro";
describe("Acceso y perfil", () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(limpiar);
  const clave = "NexoSeguro2026!";
  const datos = {
    nombre: "Ana",
    email: miembro.email,
    password: clave,
    confirm: clave,
  };
  function abrir(mode: string) {
    const ctx = contexto(mode);
    const view = TestBed.createComponent(AuthPage);
    view.detectChanges();
    return { ...ctx, view, c: view.componentInstance };
  }
  it("muestra los errores del acceso sin enviar una petición inválida", () => {
    const { c, view } = abrir("login");
    expect(c.bad("email")).toBeFalse();
    c.submit();
    view.detectChanges();
    expect(c.bad("email")).toBeTrue();
    expect(view.nativeElement.textContent).toContain("correo válido");
  });
  it("evita el doble envío, inicia sesión y redirige al foro", () => {
    const { c, pedir, ir, auth } = abrir("login");
    c.form.patchValue(datos);
    c.submit();
    c.submit();
    expect(c.busy()).toBeTrue();
    const r = pedir("POST", "/api/auth/login");
    expect(r.request.body).toEqual({ email: datos.email, password: clave });
    r.flush({ accessToken: "token-local", expiresIn: 60, usuario: miembro });
    expect(c.busy()).toBeFalse();
    expect(auth.valid()).toBeTrue();
    expect(ir).toHaveBeenCalledWith("/foro");
  });
  it("presenta el error del servidor sin perder el correo ni avanzar", () => {
    const { c, pedir, ir, view } = abrir("login");
    c.form.patchValue(datos);
    c.submit();
    falla(pedir("POST", "/api/auth/login"), 401, "Acceso denegado");
    view.detectChanges();
    expect(
      view.nativeElement.querySelector("[role=alert]").textContent,
    ).toContain("Acceso denegado");
    expect(c.form.controls.email.value).toBe(datos.email);
    expect(c.busy()).toBeFalse();
    expect(ir).not.toHaveBeenCalled();
  });
  for (const [campo, valor] of [
    ["nombre", "   "],
    ["nombre", "A".repeat(101)],
    ["email", "correo"],
    ["password", "débil"],
    ["confirm", "otra"],
  ]) {
    it(
      "impide el registro con " +
        campo +
        " inválido (" +
        valor.length +
        " caracteres)",
      () => {
        const { c } = abrir("register");
        c.form.patchValue({ ...datos, [campo]: valor });
        c.submit();
        expect(c.busy()).toBeFalse();
        if (campo === "confirm") expect(c.error()).toContain("coinciden");
        else expect(c.bad(campo as "nombre" | "email" | "password")).toBeTrue();
      },
    );
  }
  it("registra solo los campos del contrato y limpia los datos privados", () => {
    const { c, pedir, view } = abrir("register");
    c.form.patchValue({ ...datos, nombre: " Ana " });
    c.submit();
    const r = pedir("POST", "/api/auth/registro");
    expect(r.request.body).toEqual({
      nombre: "Ana",
      email: datos.email,
      password: clave,
    });
    r.flush(miembro);
    view.detectChanges();
    expect(c.form.controls.password.value).toBe("");
    expect(view.nativeElement.querySelector("output").textContent).toContain(
      "Cuenta creada",
    );
  });
  it("solicita el código y exige confirmación antes de restablecer la clave", () => {
    const { c, pedir, view } = abrir("recover");
    c.form.patchValue({ email: datos.email });
    c.submit();
    const r = pedir("POST", "/api/auth/recuperar");
    expect(r.request.body).toEqual({ email: datos.email });
    r.flush({});
    view.detectChanges();
    expect(c.sent()).toBeTrue();
    expect(view.nativeElement.querySelector("#token")).toBeTruthy();
    expect(c.notice()).toContain("Si la cuenta existe");
    c.submit();
    expect(c.bad("token")).toBeTrue();
    c.form.patchValue({ token: "codigo", password: clave, confirm: clave });
    c.submit();
    const cambio = pedir("POST", "/api/auth/restablecer");
    expect(cambio.request.body).toEqual({ token: "codigo", password: clave });
    cambio.flush({});
    expect(c.sent()).toBeFalse();
    expect(c.form.controls.token.value).toBe("");
    expect(c.notice()).toContain("actualizada");
  });
  it("permite reintentar la recuperación con un código distinto", () => {
    const { c, pedir } = abrir("recover");
    c.sent.set(true);
    c.form.patchValue({ ...datos, token: "caducado" });
    c.submit();
    falla(pedir("POST", "/api/auth/restablecer"), 400, "Código vencido");
    expect(c.sent()).toBeTrue();
    expect(c.error()).toContain("vencido");
  });
  it("actualiza la sesión y el perfil después del PUT confirmado", () => {
    iniciar();
    const { auth, pedir } = contexto();
    const c = TestBed.createComponent(ProfilePage).componentInstance;
    expect(c.form.controls.email.value).toBe(miembro.email);
    c.form.patchValue({ nombre: "Andrea" });
    c.save();
    const r = pedir("PUT", "/api/usuarios/3");
    expect(r.request.body.nombre).toBe("Andrea");
    expect(auth.user()?.nombre).toBe("Ana");
    r.flush({ ...miembro, nombre: "Andrea" });
    expect(auth.user()?.nombre).toBe("Andrea");
    expect(
      JSON.parse(sessionStorage.getItem("nexo-session")!).user.nombre,
    ).toBe("Andrea");
    expect(c.notice()).toContain("actualizado");
    expect(c.busy()).toBeFalse();
  });
  it("rechaza perfil vacío antes del envío", () => {
    contexto();
    const c = TestBed.createComponent(ProfilePage).componentInstance;
    c.save();
    expect(c.form.invalid).toBeTrue();
    expect(c.form.touched).toBeTrue();
  });
  it("un correo duplicado conserva el perfil anterior y el valor editado", () => {
    iniciar();
    const { auth, pedir } = contexto();
    const c = TestBed.createComponent(ProfilePage).componentInstance;
    c.form.patchValue({ email: "otro@example.cl" });
    c.save();
    falla(pedir("PUT", "/api/usuarios/3"), 409, "Correo ocupado");
    expect(c.error()).toContain("ocupado");
    expect(c.form.controls.email.value).toBe("otro@example.cl");
    expect(auth.user()).toEqual(miembro);
    expect(c.busy()).toBeFalse();
  });
});
