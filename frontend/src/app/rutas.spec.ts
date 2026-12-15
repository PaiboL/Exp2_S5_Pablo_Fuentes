import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { AppComponent } from "./app.component";
import { routes } from "./app.routes";
import { iniciar, limpiar, categoria, tema, pagina } from "../../testing/foro";
describe("Rutas y navegación", () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
  });
  afterEach(limpiar);
  for (const [path, titulo] of [
    ["/login", "Inicia sesión"],
    ["/registro", "Crea tu cuenta"],
    ["/recuperar", "Recupera tu acceso"],
  ]) {
    it("abre la pantalla pública " + path, async () => {
      const router = await RouterTestingHarness.create(path);
      expect(
        router.routeNativeElement
          ?.querySelector("h2")
          ?.textContent?.replace(/\s+/g, " ")
          .trim(),
      ).toBe(titulo);
    });
  }
  for (const path of [
    "/tienda",
    "/gestion",
    "/perfil",
    "/admin",
    "/temas/7",
    "/temas/nuevo",
    "/temas/7/editar",
    "/ruta-no-definida",
  ]) {
    it("protege " + path + " al navegar sin sesión", async () => {
      await RouterTestingHarness.create(path);
      expect(TestBed.inject(Router).url).toBe("/login");
    });
  }
  it("redirige al miembro fuera de administración", async () => {
    iniciar();
    await RouterTestingHarness.create("/admin");
    expect(TestBed.inject(Router).url).toBe("/foro");
    const h = TestBed.inject(HttpTestingController);
    h.expectOne("/api/categorias").flush([]);
    h.expectOne((req) => req.url === "/api/temas").flush(pagina([]));
  });
  it("permite a un administrador cargar el panel", async () => {
    iniciar("ADMIN");
    const vista = await RouterTestingHarness.create("/admin");
    expect(vista.routeNativeElement?.textContent).toContain("Administración");
    const h = TestBed.inject(HttpTestingController);
    h.expectOne("/api/usuarios?size=100").flush(pagina([]));
    for (const p of [
      "categorias",
      "contenido-admin/temas",
      "contenido-admin/comentarios",
      "moderaciones",
    ])
      h.expectOne("/api/" + p).flush([]);
  });
  it("abre el perfil del miembro", async () => {
    iniciar();
    const vista = await RouterTestingHarness.create("/perfil");
    expect(vista.routeNativeElement?.textContent).toContain("Mi perfil");
  });
  for (const editar of [true, false])
    it(
      "carga el editor en modo " + (editar ? "edición" : "creación"),
      async () => {
        iniciar();
        const vista = await RouterTestingHarness.create(
          editar ? "/temas/7/editar" : "/temas/nuevo",
        );
        const h = TestBed.inject(HttpTestingController);
        h.expectOne("/api/categorias").flush([categoria]);
        if (editar) h.expectOne("/api/temas/7").flush(tema);
        expect(
          vista.routeNativeElement?.querySelector("h1")?.textContent,
        ).toContain(editar ? "Editar tema" : "nueva conversación");
      },
    );
  it("abre el detalle de la conversación y carga comentarios", async () => {
    iniciar();
    const vista = await RouterTestingHarness.create("/temas/7");
    const h = TestBed.inject(HttpTestingController);
    h.expectOne("/api/temas/7").flush(tema);
    h.expectOne("/api/temas/7/comentarios?page=0&size=20").flush(pagina([]));
    vista.detectChanges();
    expect(vista.routeNativeElement?.textContent).toContain(tema.titulo);
  });
  for (const rol of ["ADMIN", "MEMBER", "VISITA"])
    it("presenta el menú permitido para " + rol, () => {
      if (rol !== "VISITA") iniciar(rol);
      const vista = TestBed.createComponent(AppComponent);
      vista.detectChanges();
      const nav = vista.nativeElement.querySelector("nav").textContent;
      expect(nav.includes("Administración")).toBe(rol === "ADMIN");
      expect(nav.includes("Salir")).toBe(rol !== "VISITA");
    });

  for (const gestion of [false, true]) {
    it(
      "carga la página comercial con permisos de " +
        (gestion ? "administración" : "cliente"),
      async () => {
        iniciar(gestion ? "ADMIN" : "MEMBER");
        const vista = await RouterTestingHarness.create(
          gestion ? "/gestion" : "/tienda",
        );
        const h = TestBed.inject(HttpTestingController);
        const base = gestion ? "/api/gestion/" : "/api/";
        h.expectOne(base + "productos").flush([]);
        h.expectOne(base + "pedidos").flush([]);
        vista.detectChanges();
        expect(
          vista.routeNativeElement?.querySelector("h1")?.textContent,
        ).toContain(gestion ? "Productos y pedidos" : "Tienda del campus");
      },
    );
  }
  it("impide que un cliente entre al inventario por URL", async () => {
    iniciar();
    await RouterTestingHarness.create("/gestion");
    expect(TestBed.inject(Router).url).toBe("/foro");
    const h = TestBed.inject(HttpTestingController);
    h.expectOne("/api/categorias").flush([]);
    h.expectOne((req) => req.url === "/api/temas").flush(pagina([]));
  });
});
