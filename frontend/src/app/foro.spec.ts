import { TestBed } from "@angular/core/testing";
import { ForoApiService } from "./foro-api.service";
import { ForumPage } from "./forum.page";
import { EditorPage } from "./editor.page";
import {
  contexto,
  limpiar,
  categoria,
  tema,
  pagina,
  falla,
} from "../../testing/foro";

describe("Listado y editor", () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(limpiar);
  it("consulta la primera página sin filtros al omitir parámetros", () => {
    const { h, pedir } = contexto();
    const api = TestBed.inject(ForoApiService);
    api.topics().subscribe((result) => expect(result.content).toEqual([tema]));
    const r = h.expectOne((req) => req.url === "/api/temas");
    expect(r.request.params.get("page")).toBe("0");
    expect(r.request.params.get("size")).toBe("8");
    expect(r.request.params.get("q")).toBe("");
    expect(r.request.params.has("categoriaId")).toBeFalse();
    r.flush(pagina([tema]));
    api.comments(7).subscribe((result) => expect(result.content).toEqual([]));
    pedir("GET", "/api/temas/7/comentarios?page=0&size=20").flush(pagina([]));
  });
  function listado() {
    const ctx = contexto();
    const view = TestBed.createComponent(ForumPage);
    const c = view.componentInstance;
    function responder(texto = "", filtro = "", n = 0) {
      ctx.pedir("GET", "/api/categorias").flush([categoria]);
      const r = ctx.h.expectOne((req) => req.url === "/api/temas");
      expect(r.request.method).toBe("GET");
      expect(r.request.params.get("q")).toBe(texto);
      expect(r.request.params.get("categoriaId")).toBe(filtro || null);
      expect(r.request.params.get("page")).toBe(String(n));
      return r;
    }
    return { ...ctx, view, c, responder };
  }
  it("renderiza el título y el enlace al detalle al finalizar la carga", () => {
    const { c, view, responder } = listado();
    expect(c.f.loading()).toBeTrue();
    responder().flush(pagina([tema]));
    view.detectChanges();
    expect(c.f.loading()).toBeFalse();
    expect(c.f.total()).toBe(1);
    expect(
      view.nativeElement.querySelector("article a").getAttribute("href"),
    ).toBe("/temas/7");
    expect(view.nativeElement.textContent).toContain(tema.titulo);
  });
  it("distingue búsqueda vacía de error de conexión", () => {
    const { view, responder } = listado();
    responder().flush(pagina([]));
    view.detectChanges();
    expect(view.nativeElement.querySelector(".empty-state")).toBeTruthy();
    expect(view.nativeElement.querySelector("[role=alert]")).toBeNull();
  });
  it("conserva el filtro al paginar y reinicia la página tras otra búsqueda", () => {
    const { c, responder } = listado();
    responder().flush(pagina([tema], 2));
    c.select(2);
    responder("", "2").flush(pagina([tema], 2));
    c.change(1);
    responder("", "2", 1).flush(pagina([], 2));
    c.q = "VLAN & PLC";
    c.search();
    responder(c.q, "2").flush(pagina([tema]));
    expect(c.page).toBe(0);
    expect(c.f.topics()).toEqual([tema]);
  });
  it("cancela búsquedas anteriores sin reemplazar el último resultado", () => {
    const { c, responder } = listado();
    const vieja = responder();
    c.q = "nueva";
    c.search();
    expect(vieja.cancelled).toBeTrue();
    expect(c.f.loading()).toBeTrue();
    responder("nueva").flush(pagina([tema]));
    expect(c.f.topics()[0].id).toBe(7);
  });
  it("permite reintentar desde el botón luego de un 500", () => {
    const { c, view, responder } = listado();
    falla(responder(), 500, "Foro en mantenimiento");
    view.detectChanges();
    expect(view.nativeElement.textContent).toContain("mantenimiento");
    view.nativeElement.querySelector("[role=alert] button").click();
    responder().flush(pagina([]));
    expect(c.f.error()).toBe("");
  });
  const datos = {
    titulo: tema.titulo,
    contenido: tema.contenido,
    categoriaId: 2,
  };
  function editor(id?: number) {
    const ctx = contexto("", id);
    const view = TestBed.createComponent(EditorPage);
    const c = view.componentInstance;
    const categorias = ctx.pedir("GET", "/api/categorias");
    return { ...ctx, c, view, categorias };
  }
  for (const [campo, valor] of Object.entries({
    titulo: "   ",
    contenido: "\n ",
    categoriaId: 0,
  })) {
    it("rechaza un tema con " + campo + " inválido", () => {
      const { c, categorias } = editor();
      categorias.flush([categoria]);
      c.form.patchValue({ ...datos, [campo]: valor });
      c.save();
      expect(c.form.invalid).toBeTrue();
      expect(c.form.touched).toBeTrue();
    });
  }
  it("rechaza títulos y mensajes que superan el máximo", () => {
    const { c, categorias } = editor();
    categorias.flush([]);
    c.form.patchValue({ titulo: "x".repeat(151), contenido: "x".repeat(4001) });
    expect(c.form.controls.titulo.hasError("maxlength")).toBeTrue();
    expect(c.form.controls.contenido.hasError("maxlength")).toBeTrue();
  });
  it("publica y abre el identificador asignado por el servidor", () => {
    const { c, categorias, pedir, navegar } = editor();
    categorias.flush([categoria]);
    expect(c.categories()).toEqual([categoria]);
    c.form.setValue(datos);
    c.save();
    expect(c.busy()).toBeTrue();
    const r = pedir("POST", "/api/temas");
    expect(r.request.body).toEqual(datos);
    r.flush(tema);
    expect(navegar).toHaveBeenCalledWith(["/temas", 7]);
    expect(c.busy()).toBeFalse();
  });
  it("impide escribir sobre un tema sin cargar y bloquea reenvíos", () => {
    const { c, view, categorias, pedir } = editor(7);
    categorias.flush([categoria]);
    view.detectChanges();
    expect(view.nativeElement.querySelector("#titulo")).toBeNull();
    c.save();
    pedir("GET", "/api/temas/7").flush(tema);
    view.detectChanges();
    expect(view.nativeElement.querySelector("#titulo").value).toBe(tema.titulo);
    c.form.patchValue({ titulo: "Actualizado" });
    c.save();
    c.save();
    const r = pedir("PUT", "/api/temas/7");
    expect(r.request.body.titulo).toBe("Actualizado");
    r.flush(tema);
  });
  it("precarga un tema y modifica únicamente sus campos editables", () => {
    const { c, categorias, pedir, navegar } = editor(7);
    categorias.flush([categoria]);
    pedir("GET", "/api/temas/7").flush(tema);
    expect(c.form.getRawValue()).toEqual(datos);
    c.form.patchValue({ titulo: "Corrección" });
    c.save();
    const r = pedir("PUT", "/api/temas/7");
    expect(r.request.body).toEqual({ ...datos, titulo: "Corrección" });
    r.flush(tema);
    expect(navegar).toHaveBeenCalled();
  });
  it("retiene el borrador ante falta de permisos", () => {
    const { c, categorias, pedir, navegar } = editor();
    categorias.flush([categoria]);
    c.form.setValue(datos);
    c.save();
    falla(pedir("POST", "/api/temas"), 403, "Sin permisos");
    expect(c.error()).toContain("permisos");
    expect(c.form.getRawValue()).toEqual(datos);
    expect(navegar).not.toHaveBeenCalled();
    expect(c.busy()).toBeFalse();
  });
  it("expone errores durante la carga de categorías y tema", () => {
    const { c, categorias, pedir } = editor(7);
    falla(categorias, 500, "Sin categorías");
    expect(c.error()).toBe("Sin categorías");
    falla(pedir("GET", "/api/temas/7"), 404, "Tema ausente");
    expect(c.error()).toBe("Tema ausente");
  });
});
