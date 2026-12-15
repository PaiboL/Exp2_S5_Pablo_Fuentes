import { inject, Injectable, signal, computed } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { forkJoin, finalize, Observable } from "rxjs";
import { message } from "./core";

export interface Ficha {
  nombre: string;
  descripcion: string;
  imagen: string;
  precio: number;
  stock: number;
  version: number | null;
}
export interface Producto extends Ficha {
  id: number;
  activo: boolean;
}
interface Detalle {
  productoId: number;
  nombre: string;
  precio: number;
  cantidad: number;
}
export interface Pedido {
  id: number;
  cliente: number;
  fecha: string;
  estado: string;
  total: number;
  detalles: Detalle[];
}
export function pesos(n: number) {
  return "$" + n.toLocaleString("es-CL");
}
export function estado(s: string) {
  return (
    (
      {
        PAGADO_SIMULADO: "Pago simulado",
        LISTO: "Listo para retirar",
        ENTREGADO: "Entregado",
      } as Record<string, string>
    )[s] ?? s
  );
}
@Injectable()
export class TiendaFacade {
  private readonly http = inject(HttpClient);
  private referencia = crypto.randomUUID();
  private gestion = false;
  readonly productos = signal<Producto[]>([]);
  readonly pedidos = signal<Pedido[]>([]);
  readonly cantidades = signal<Record<number, number>>({});
  readonly filtro = signal("");
  readonly error = signal("");
  readonly aviso = signal("");
  readonly ocupado = signal(false);
  readonly recibo = signal<Pedido | null>(null);
  readonly visibles = computed(() =>
    this.productos().filter((p) =>
      p.nombre.toLowerCase().includes(this.filtro().trim().toLowerCase()),
    ),
  );
  readonly lineas = computed(() =>
    this.productos()
      .filter((p) => this.cantidades()[p.id] > 0)
      .map((p) => ({ ...p, cantidad: this.cantidades()[p.id] })),
  );
  readonly total = computed(() =>
    this.lineas().reduce((sum, p) => sum + p.precio * p.cantidad, 0),
  );
  private ejecutar<T>(peticion: Observable<T>, ok: (r: T) => void) {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    this.error.set("");
    this.aviso.set("");
    peticion
      .pipe(finalize(() => this.ocupado.set(false)))
      .subscribe({ next: ok, error: (e) => this.error.set(message(e)) });
  }
  cargar(gestion: boolean) {
    this.gestion = gestion;
    const base = gestion ? "/api/gestion/" : "/api/";
    this.ejecutar(
      forkJoin({
        productos: this.http.get<Producto[]>(base + "productos"),
        pedidos: this.http.get<Pedido[]>(base + "pedidos"),
      }),
      (r) => {
        this.productos.set(r.productos);
        this.pedidos.set(r.pedidos);
        this.cantidades.set({});
        this.recibo.set(null);
        this.referencia = crypto.randomUUID();
      },
    );
  }
  actualizar() {
    this.cargar(this.gestion);
  }
  ajustar(p: Producto, cambio: number) {
    const n = (this.cantidades()[p.id] ?? 0) + cambio;
    if (this.ocupado() || n < 0 || n > Math.min(99, p.stock)) return;
    this.referencia = crypto.randomUUID();
    this.cantidades.update((actual) => ({ ...actual, [p.id]: n }));
  }
  pagar() {
    if (!this.total()) return;
    const lineas = this.lineas().map((p) => ({
      productoId: p.id,
      cantidad: p.cantidad,
      precio: p.precio,
    }));
    this.ejecutar(
      this.http.post<Pedido>("/api/pedidos", {
        referencia: this.referencia,
        lineas,
      }),
      (r) => {
        this.productos.update((ps) =>
          ps.map((p) => ({
            ...p,
            stock: p.stock - (this.cantidades()[p.id] ?? 0),
          })),
        );
        this.cantidades.set({});
        this.pedidos.update((ps) => [r, ...ps]);
        this.recibo.set(r);
      },
    );
  }
  guardar(id: number | null, f: Ficha, fin: () => void) {
    const base = "/api/gestion/productos";
    this.ejecutar(
      id === null
        ? this.http.post<Producto>(base, f)
        : this.http.put<Producto>(base + "/" + id, f),
      (r) => {
        this.productos.update((ps) => [r, ...ps.filter((p) => p.id !== r.id)]);
        this.aviso.set("Producto publicado.");
        fin();
      },
    );
  }
  retirar(id: number) {
    this.ejecutar(this.http.delete("/api/gestion/productos/" + id), () => {
      this.productos.update((ps) =>
        ps.map((p) => (p.id === id ? { ...p, activo: false } : p)),
      );
      this.aviso.set("Producto retirado del catálogo.");
    });
  }
  avanzar(p: Pedido) {
    const siguiente = p.estado === "PAGADO_SIMULADO" ? "LISTO" : "ENTREGADO";
    this.ejecutar(
      this.http.put<Pedido>("/api/gestion/pedidos/" + p.id, {
        estado: siguiente,
      }),
      (r) => {
        this.pedidos.update((ps) =>
          ps.map((item) => (item.id === r.id ? r : item)),
        );
        this.aviso.set("Pedido actualizado.");
      },
    );
  }
}
