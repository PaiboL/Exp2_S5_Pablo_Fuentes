import { TestBed } from "@angular/core/testing";
import { TopicPage } from "./topic.page";
import {
  contexto,
  limpiar,
  tema,
  pagina,
  comentario,
  miembro,
  falla,
  iniciar,
} from "../../testing/foro";
describe("Conversaciones", () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(limpiar);
  function abrir(rol = "MEMBER") {
    iniciar(rol);
    const ctx = contexto("", 7);
    const view = TestBed.createComponent(TopicPage);
    const c = view.componentInstance;
    function cargar(n = 0, respuestas = [comentario]) {
      ctx.pedir("GET", "/api/temas/7").flush(tema);
      ctx
        .pedir("GET", "/api/temas/7/comentarios?page=" + n + "&size=20")
        .flush(pagina(respuestas, 2));
    }
    cargar();
    return { ...ctx, view, c, cargar };
  }
  it("ofrece acciones de edición solo para contenido del autor", () => {
    const { view, c } = abrir();
    view.detectChanges();
    expect(c.topic()).toEqual(tema);
    expect(c.comments()).toEqual([comentario]);
    expect(view.nativeElement.textContent).toContain("Editar tema");
    expect(view.nativeElement.textContent).not.toContain("Editar comentario");
  });
  for (const rol of ["MODERATOR", "ADMIN"])
    it("permite al rol " + rol + " gestionar contenido de otro autor", () => {
      const { c, view } = abrir(rol);
      view.detectChanges();
      expect(c.own(8)).toBeTrue();
      expect(view.nativeElement.textContent).toContain("Editar comentario");
    });
  it("no ofrece permisos de edición tras cerrar sesión", () => {
    const { auth, c } = abrir();
    auth.logout();
    expect(c.own(miembro.id)).toBeFalse();
  });
  it("navega por las páginas de respuestas", () => {
    const { c, cargar } = abrir();
    c.change(1);
    cargar(1, []);
    expect(c.comments()).toEqual([]);
    expect(c.pages()).toBe(2);
    c.change(-1);
    cargar();
    expect(c.page).toBe(0);
  });
  it("presenta un tema no disponible y cancela la consulta de respuestas", () => {
    const { pedir } = contexto("", 7);
    const c = TestBed.createComponent(TopicPage).componentInstance;
    const otra = pedir("GET", "/api/temas/7/comentarios?page=0&size=20");
    falla(pedir("GET", "/api/temas/7"), 404, "Tema no disponible");
    expect(otra.cancelled).toBeTrue();
    expect(c.topic()).toBeNull();
    expect(c.error()).toContain("no disponible");
  });
  for (const valor of ["", "  \n ", "a".repeat(2001)])
    it("no publica un comentario inválido de longitud " + valor.length, () => {
      const { c } = abrir();
      c.comment.setValue(valor);
      c.save();
      expect(c.comment.invalid).toBeTrue();
      expect(c.comment.touched).toBeTrue();
      expect(c.busy()).toBeFalse();
    });
  it("publica 2000 caracteres y vuelve a la primera página", () => {
    const { c, pedir, cargar } = abrir();
    c.page = 1;
    const contenido = "a".repeat(2000);
    c.comment.setValue(contenido);
    c.save();
    expect(c.busy()).toBeTrue();
    const r = pedir("POST", "/api/temas/7/comentarios");
    expect(r.request.body).toEqual({ contenido });
    r.flush({ ...comentario, contenido });
    cargar(0, [{ ...comentario, contenido }]);
    expect(c.comments()[0].contenido).toBe(contenido);
    expect(c.comment.value).toBe("");
    expect(c.page).toBe(0);
    expect(c.busy()).toBeFalse();
  });
  it("enfoca el campo y permite cancelar sin guardar", () => {
    const { c, view } = abrir("ADMIN");
    view.detectChanges();
    const focus = spyOn(
      view.nativeElement.querySelector("#comentario"),
      "focus",
    );
    c.edit(comentario);
    expect(focus).toHaveBeenCalled();
    expect(c.comment.value).toBe(comentario.contenido);
    c.cancel();
    expect(c.comment.value).toBe("");
    expect(c.editing).toBeNull();
  });
  it("actualiza el comentario seleccionado y recarga la conversación", () => {
    const { c, pedir, cargar } = abrir("ADMIN");
    c.edit(comentario);
    c.comment.setValue("Rectificación");
    c.save();
    const r = pedir("PUT", "/api/comentarios/11");
    expect(r.request.body).toEqual({ contenido: "Rectificación" });
    r.flush({});
    cargar(0, [{ ...comentario, contenido: "Rectificación" }]);
    expect(c.editing).toBeNull();
    expect(c.notice()).toContain("guardado");
    expect(c.comments()[0].contenido).toBe("Rectificación");
  });
  it("conserva el mensaje escrito al fallar el servidor", () => {
    const { c, pedir } = abrir();
    c.comment.setValue("Intento");
    c.save();
    falla(pedir("POST", "/api/temas/7/comentarios"), 500);
    expect(c.comment.value).toBe("Intento");
    expect(c.busy()).toBeFalse();
    expect(c.error()).toContain("rechazada");
  });
  it("cancelar ambas eliminaciones evita peticiones y navegación", () => {
    const { c, ir } = abrir();
    spyOn(window, "confirm").and.returnValue(false);
    c.deleteComment(11);
    c.deleteTopic();
    expect(ir).not.toHaveBeenCalled();
    expect(c.comments().length).toBe(1);
  });
  it("al borrar la respuesta editada se cierra la edición", () => {
    const { c, pedir, cargar } = abrir("ADMIN");
    spyOn(window, "confirm").and.returnValue(true);
    c.edit(comentario);
    c.deleteComment(11);
    pedir("DELETE", "/api/comentarios/11").flush(null);
    cargar(0, []);
    expect(c.editing).toBeNull();
    expect(c.comments()).toEqual([]);
    expect(c.notice()).toContain("eliminado");
  });
  it("borrar otra respuesta mantiene el borrador activo", () => {
    const { c, pedir, cargar } = abrir("ADMIN");
    spyOn(window, "confirm").and.returnValue(true);
    c.edit(comentario);
    c.deleteComment(12);
    pedir("DELETE", "/api/comentarios/12").flush(null);
    cargar();
    expect(c.editing).toBe(11);
  });
  it("vuelve al foro después de confirmar la eliminación del tema", () => {
    const { c, pedir, ir } = abrir();
    spyOn(window, "confirm").and.returnValue(true);
    c.deleteTopic();
    pedir("DELETE", "/api/temas/7").flush(null);
    expect(ir).toHaveBeenCalledWith("/foro");
  });
  it("informa permisos insuficientes sin ocultar las respuestas ni navegar", () => {
    const { c, pedir, ir } = abrir();
    spyOn(window, "confirm").and.returnValue(true);
    c.deleteComment(11);
    falla(pedir("DELETE", "/api/comentarios/11"), 403, "Solo el autor");
    expect(c.error()).toBe("Solo el autor");
    c.deleteTopic();
    falla(pedir("DELETE", "/api/temas/7"), 403, "Sin permiso");
    expect(c.error()).toBe("Sin permiso");
    expect(ir).not.toHaveBeenCalled();
  });
});
