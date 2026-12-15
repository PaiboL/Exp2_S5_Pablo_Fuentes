import { TestBed } from "@angular/core/testing";
import { ActivatedRoute } from "@angular/router";
import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { TiendaPage } from "./tienda.page";
import { Producto, Pedido, estado, pesos } from "./tienda.facade";

describe("Tienda del campus", () => {
  const p: Producto = {
    id: 1,
    nombre: "Agenda",
    descripcion: "Semanal",
    precio: 6000,
    stock: 2,
    activo: true,
    version: 0,
    imagen: "agenda",
  };
  const otro = { ...p, id: 2, nombre: "Bolso", precio: 4000 };
  const orden: Pedido = {
    id: 14,
    cliente: 3,
    total: 6000,
    fecha: "2026-12-15",
    estado: "PAGADO_SIMULADO",
    detalles: [
      { productoId: 1, cantidad: 1, nombre: p.nombre, precio: p.precio },
    ],
  };
  let http: HttpTestingController;
  function abrir(gestion = false) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { gestion } } },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const vista = TestBed.createComponent(TiendaPage);
    const base = gestion ? "/api/gestion/" : "/api/";
    http.expectOne(base + "productos").flush([p, otro]);
    http.expectOne(base + "pedidos").flush([]);
    vista.detectChanges();
    return vista.componentInstance;
  }
  afterEach(() => http?.verify());
  it("busca sin distinguir mayúsculas y recorta espacios", () => {
    const t = abrir().tienda;
    t.filtro.set("  aGEN ");
    expect(t.visibles()).toEqual([p]);
  });
  it("calcula el total de dos artículos distintos", () => {
    const t = abrir().tienda;
    t.ajustar(p, 1);
    t.ajustar(otro, 1);
    expect(t.total()).toBe(10000);
  });
  it("respeta el límite de existencias y permite quitar la última unidad", () => {
    const t = abrir().tienda;
    t.ajustar(p, 2);
    t.ajustar(p, 1);
    expect(t.total()).toBe(12000);
    t.ajustar(p, -2);
    t.ajustar(p, -1);
    expect(t.lineas()).toEqual([]);
  });
  it("impide pagar sin artículos", () => {
    abrir().tienda.pagar();
    http.expectNone("/api/pedidos");
  });
  it("evita el doble envío y muestra el comprobante devuelto por el servidor", () => {
    const t = abrir().tienda;
    t.ajustar(p, 1);
    t.pagar();
    t.pagar();
    t.ajustar(p, 1);
    const r = http.expectOne("/api/pedidos");
    expect(r.request.method).toBe("POST");
    expect(r.request.body.lineas).toEqual([
      { productoId: 1, cantidad: 1, precio: 6000 },
    ]);
    r.flush(orden);
    expect(t.recibo()).toEqual(orden);
    expect(t.total()).toBe(0);
    expect(t.productos().map((x) => x.stock)).toEqual([1, 2]);
    expect(t.pedidos()).toEqual([orden]);
  });
  it("mantiene la referencia de un reintento tras una respuesta perdida", () => {
    const t = abrir().tienda;
    t.ajustar(p, 1);
    t.pagar();
    const a = http.expectOne("/api/pedidos");
    a.flush({ error: "Sin stock" }, { status: 409, statusText: "Conflict" });
    expect(t.error()).toBe("Sin stock");
    expect(t.total()).toBe(6000);
    t.pagar();
    const b = http.expectOne("/api/pedidos");
    expect(b.request.body.referencia).toBe(a.request.body.referencia);
    b.flush(orden);
  });
  it("actualizar recarga el catálogo y libera el carrito", () => {
    const t = abrir().tienda;
    t.ajustar(p, 1);
    t.actualizar();
    http.expectOne("/api/productos").flush([otro]);
    http.expectOne("/api/pedidos").flush([orden]);
    expect(t.total()).toBe(0);
    expect(t.productos()).toEqual([otro]);
  });
  it("impide publicar precios decimales, inventario negativo y textos vacíos", () => {
    const c = abrir(true);
    c.form.patchValue({
      nombre: "  ",
      precio: 0.2,
      descripcion: " ",
      stock: -1,
    });
    c.guardar();
    for (const x of ["nombre", "precio", "stock", "descripcion"])
      expect(c.form.get(x)?.invalid).toBeTrue();
    http.expectNone("/api/gestion/productos");
  });
  it("crea una ficha sin versión previa", () => {
    const c = abrir(true);
    c.form.patchValue(p);
    c.guardar();
    const r = http.expectOne("/api/gestion/productos");
    expect(r.request.body.version).toBeNull();
    expect(r.request.method).toBe("POST");
    r.flush({ ...p, id: 5 });
    expect(c.tienda.productos().length).toBe(3);
  });
  it("incluye la versión del producto en una edición", () => {
    const c = abrir(true);
    c.editar(p);
    c.form.patchValue({ precio: 5000 });
    c.guardar();
    const r = http.expectOne("/api/gestion/productos/1");
    expect(r.request.method).toBe("PUT");
    expect(r.request.body.version).toBe(0);
    r.flush({ ...p, precio: 5000 });
    expect(c.edicion).toBeNull();
    expect(c.tienda.productos()[0].precio).toBe(5000);
  });
  it("cancela el retiro de una ficha", () => {
    const c = abrir(true);
    spyOn(window, "confirm").and.returnValue(false);
    c.retirar(p);
    http.expectNone("/api/gestion/productos/1");
  });
  it("retira sin borrar el historial ni cambiar otros productos", () => {
    const c = abrir(true);
    spyOn(window, "confirm").and.returnValue(true);
    c.retirar(p);
    const r = http.expectOne("/api/gestion/productos/1");
    expect(r.request.method).toBe("DELETE");
    r.flush(null);
    expect(c.tienda.productos().map((x) => x.activo)).toEqual([false, true]);
  });
  it("prepara y entrega un pedido sin alterar otros", () => {
    const t = abrir(true).tienda;
    t.pedidos.set([orden, { ...orden, id: 22 }]);
    for (const nuevo of ["LISTO", "ENTREGADO"]) {
      t.avanzar(t.pedidos()[0]);
      const r = http.expectOne("/api/gestion/pedidos/14");
      expect(r.request.body.estado).toBe(nuevo);
      r.flush({ ...orden, estado: nuevo });
      expect(t.pedidos()[0].estado).toBe(nuevo);
    }
    expect(t.pedidos()[1].estado).toBe(orden.estado);
  });
  it("identifica los estados del retiro y formatea pesos chilenos", () => {
    expect(estado("LISTO")).toBe("Listo para retirar");
    expect(estado("OTRO")).toBe("OTRO");
    expect(pesos(11980)).toBe("$11.980");
  });
});
