import { TestBed } from "@angular/core/testing";
import { AdminPage } from "./admin.page";
import {
  contexto,
  limpiar,
  miembro,
  tema,
  comentario,
  categoria,
  decision,
  pagina,
  falla,
  iniciar,
} from "../../testing/foro";
describe("Administración", () => {
  beforeEach(() => {
    sessionStorage.clear();
    iniciar("ADMIN");
  });
  afterEach(limpiar);
  function panel() {
    const ctx = contexto();
    const view = TestBed.createComponent(AdminPage);
    const c = view.componentInstance;
    function cargar() {
      ctx.pedir("GET", "/api/usuarios?size=100").flush(pagina([miembro]));
      ctx.pedir("GET", "/api/categorias").flush([categoria]);
      ctx.pedir("GET", "/api/contenido-admin/temas").flush([tema]);
      ctx.pedir("GET", "/api/contenido-admin/comentarios").flush([comentario]);
      ctx.pedir("GET", "/api/moderaciones").flush([decision]);
    }
    cargar();
    return { ...ctx, c, view, cargar };
  }
  it("reúne los datos de los tres servicios y presenta el contenido", () => {
    const { view, c } = panel();
    view.detectChanges();
    expect(view.nativeElement.textContent).toContain(tema.titulo);
    expect(view.nativeElement.textContent).toContain(comentario.contenido);
    expect(c.users()).toEqual([miembro]);
    expect(c.categories()).toEqual([categoria]);
    expect(c.decisions()).toEqual([decision]);
    expect(c.busy()).toBeFalse();
  });
  it("avisa si el panel no puede completar una consulta", () => {
    const { pedir, h } = contexto();
    const c = TestBed.createComponent(AdminPage).componentInstance;
    const r = pedir("GET", "/api/usuarios?size=100");
    const resto = h.match(() => true);
    falla(r, 403, "Solo administrador");
    expect(resto.every((req) => req.cancelled)).toBeTrue();
    expect(c.error()).toContain("administrador");
    expect(c.busy()).toBeFalse();
  });
  for (const tipo of ["TEMA", "COMENTARIO"])
    it(
      "bloquea " + tipo + " y espera la recarga antes de permitir otra acción",
      () => {
        const { c, pedir, cargar } = panel();
        c.choose(tipo, 7);
        c.motivo = "  Duplicado  ";
        c.block();
        const r = pedir("POST", "/api/moderaciones");
        expect(r.request.body).toEqual({
          tipo,
          recursoId: 7,
          motivo: "Duplicado",
        });
        r.flush(decision);
        expect(c.busy()).toBeTrue();
        expect(c.target).toBeNull();
        c.role(miembro, "ADMIN");
        cargar();
        expect(c.busy()).toBeFalse();
        expect(c.notice()).toContain("bloqueado");
      },
    );
  it("rechaza bloqueos sin destino y motivos vacíos o demasiado largos", () => {
    const { c } = panel();
    c.block();
    expect(c.error()).toContain("motivo");
    c.choose("TEMA", 7);
    for (const v of ["   ", "x".repeat(301)]) {
      c.motivo = v;
      c.block();
      expect(c.error()).toContain("300");
      expect(c.busy()).toBeFalse();
    }
  });
  for (const bloqueado of [true, false])
    it("cambia una decisión cuyo bloqueo es " + bloqueado, () => {
      const { c, pedir, cargar } = panel();
      c.toggle({ ...decision, bloqueado });
      const r = pedir("PUT", "/api/moderaciones/12");
      expect(r.request.body).toEqual({
        motivo: "Repetido",
        bloqueado: !bloqueado,
      });
      r.flush({});
      cargar();
      expect(c.notice()).toContain("actualizado");
    });
  it("no ejecuta eliminaciones canceladas", () => {
    const { c } = panel();
    const confirmar = spyOn(window, "confirm").and.returnValue(false);
    c.remove(decision);
    c.deleteUser(miembro);
    c.deleteCategory(categoria);
    expect(confirmar).toHaveBeenCalledTimes(3);
    expect(c.notice()).toBe("");
  });
  it("elimina la decisión confirmada", () => {
    const { c, pedir, cargar } = panel();
    spyOn(window, "confirm").and.returnValue(true);
    c.remove(decision);
    pedir("DELETE", "/api/moderaciones/12").flush(null);
    cargar();
    expect(c.notice()).toContain("Decisión eliminada");
  });
  it("informa cuándo se aplica el cambio de rol", () => {
    const { c, pedir, cargar } = panel();
    c.role(miembro, "MODERATOR");
    const r = pedir("PUT", "/api/usuarios/3/rol");
    expect(r.request.body).toEqual({ rol: "MODERATOR" });
    r.flush({});
    cargar();
    expect(c.notice()).toContain("nueva sesión");
  });
  it("elimina una cuenta confirmada y vuelve a consultar el panel", () => {
    const { c, pedir, cargar } = panel();
    spyOn(window, "confirm").and.returnValue(true);
    c.deleteUser(miembro);
    pedir("DELETE", "/api/usuarios/3").flush(null);
    cargar();
    expect(c.notice()).toContain("Cuenta eliminada");
  });
  it("rechaza datos en blanco en la categoría", () => {
    const { c } = panel();
    c.saveCategory();
    expect(c.error()).toContain("Completa");
    c.nombre = "Redes";
    c.descripcion = " ";
    c.saveCategory();
    expect(c.busy()).toBeFalse();
  });
  it("crea una categoría sin espacios laterales y limpia el formulario tras confirmar", () => {
    const { c, pedir, cargar } = panel();
    c.nombre = "  Redes ";
    c.descripcion = " Conectividad ";
    c.saveCategory();
    const r = pedir("POST", "/api/categorias");
    expect(r.request.body).toEqual({
      nombre: "Redes",
      descripcion: "Conectividad",
    });
    expect(c.nombre.trim()).toBe("Redes");
    r.flush(categoria);
    cargar();
    expect(c.nombre).toBe("");
    expect(c.descripcion).toBe("");
  });
  it("conserva el borrador después de un conflicto y admite corregirlo", () => {
    const { c, pedir, cargar } = panel();
    c.edit(categoria);
    c.nombre = "Repetida";
    c.saveCategory();
    falla(pedir("PUT", "/api/categorias/2"), 409, "Ya existe");
    expect(c.error()).toContain("existe");
    expect(c.categoryId).toBe(2);
    expect(c.nombre).toBe("Repetida");
    expect(c.busy()).toBeFalse();
    c.nombre = "Redes LAN";
    c.saveCategory();
    const r = pedir("PUT", "/api/categorias/2");
    expect(r.request.body.nombre).toBe("Redes LAN");
    r.flush(categoria);
    cargar();
    expect(c.categoryId).toBeNull();
    expect(c.error()).toBe("");
  });
  it("muestra el mínimo de cinco indicado por el servidor al rechazar una baja", () => {
    const { c, pedir } = panel();
    spyOn(window, "confirm").and.returnValue(true);
    c.deleteCategory(categoria);
    falla(
      pedir("DELETE", "/api/categorias/2"),
      409,
      "Mantener cinco categorías",
    );
    expect(c.error()).toContain("cinco");
    expect(c.notice()).toBe("");
  });
});
