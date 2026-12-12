import { TestBed } from "@angular/core/testing";
import {
  provideRouter,
  Router,
  ActivatedRoute,
  convertToParamMap,
} from "@angular/router";
import { provideHttpClient, withInterceptors } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from "@angular/common/http/testing";
import { AuthFacade, authInterceptor } from "../src/app/core";
import { Category, Topic, Comment, User, Decision } from "../src/app/models";

export const miembro: User = {
  id: 3,
  nombre: "Ana",
  email: "ana@example.cl",
  rol: "MEMBER",
};
export const categoria: Category = {
  id: 2,
  nombre: "Redes",
  descripcion: "Conectividad",
};
export const tema: Topic = {
  id: 7,
  autorId: 3,
  categoriaId: 2,
  categoria: "Redes",
  titulo: "Diseño de red",
  contenido: "¿Cómo segmentar un laboratorio?",
  creadoEn: "2026-11-15T13:00:00Z",
  bloqueado: false,
};
export const comentario: Comment = {
  id: 11,
  temaId: 7,
  autorId: 8,
  contenido: "Podemos separar las VLAN.",
  creadoEn: tema.creadoEn,
  bloqueado: false,
};
export const decision: Decision = {
  id: 12,
  tipo: "TEMA",
  recursoId: 7,
  motivo: "Repetido",
  bloqueado: true,
  fecha: tema.creadoEn,
  actorId: 1,
};
export const pagina = <T>(content: T[], totalPages = 1) => ({
  content,
  totalElements: content.length,
  totalPages,
  number: 0,
});
export function contexto(mode = "login", id?: number) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: {
            data: { mode },
            paramMap: convertToParamMap(id ? { id } : {}),
            params: { id },
          },
        },
      },
    ],
  });
  const h = TestBed.inject(HttpTestingController),
    router = TestBed.inject(Router),
    auth = TestBed.inject(AuthFacade);
  const ir = spyOn(router, "navigateByUrl").and.resolveTo(true);
  const navegar = spyOn(router, "navigate").and.resolveTo(true);
  const pedir = (method: string, url: string) => h.expectOne({ method, url });
  return { h, router, auth, ir, navegar, pedir };
}
export function limpiar() {
  TestBed.inject(HttpTestingController).verify();
  sessionStorage.clear();
}
export function falla(
  req: TestRequest,
  status = 400,
  mensaje = "Solicitud rechazada",
) {
  req.flush({ mensaje }, { status, statusText: "Error de prueba" });
}
export function iniciar(rol = "MEMBER") {
  sessionStorage.setItem(
    "nexo-session",
    JSON.stringify({
      until: Date.now() + 120000,
      token: "sesion-prueba",
      user: { ...miembro, rol },
    }),
  );
}
