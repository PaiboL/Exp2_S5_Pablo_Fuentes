import { Component, inject } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { DatePipe } from "@angular/common";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { TiendaFacade, Producto, pesos, estado } from "./tienda.facade";
@Component({
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe],
  providers: [TiendaFacade],
  templateUrl: "./tienda.page.html",
  styleUrl: "./tienda.page.css",
})
export class TiendaPage {
  readonly tienda = inject(TiendaFacade);
  readonly admin = inject(ActivatedRoute).snapshot.data["gestion"] === true;
  readonly pesos = pesos;
  readonly estado = estado;
  readonly imagenes = [
    "cuaderno",
    "taza",
    "bolso",
    "agenda",
    "libro",
    "lapices",
  ];
  private readonly fb = inject(FormBuilder).nonNullable;
  readonly form = this.fb.group({
    nombre: [
      "",
      [Validators.required, Validators.maxLength(80), Validators.pattern(/\S/)],
    ],
    descripcion: [
      "",
      [
        Validators.required,
        Validators.maxLength(250),
        Validators.pattern(/\S/),
      ],
    ],
    imagen: ["cuaderno", Validators.required],
    precio: [
      1000,
      [
        Validators.required,
        Validators.min(1),
        Validators.max(99999999),
        Validators.pattern(/^\d+$/),
      ],
    ],
    stock: [
      1,
      [
        Validators.required,
        Validators.min(0),
        Validators.max(99999),
        Validators.pattern(/^\d+$/),
      ],
    ],
  });
  edicion: Producto | null = null;
  constructor() {
    this.tienda.cargar(this.admin);
  }
  editar(p: Producto | null) {
    this.edicion = p;
    this.form.reset();
    if (p) this.form.patchValue(p);
  }
  guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.tienda.guardar(
      this.edicion?.id ?? null,
      { ...this.form.getRawValue(), version: this.edicion?.version ?? null },
      () => this.editar(null),
    );
  }
  retirar(p: Producto) {
    if (confirm("¿Retirar " + p.nombre + " de la tienda?")) {
      this.editar(null);
      this.tienda.retirar(p.id);
    }
  }
}
