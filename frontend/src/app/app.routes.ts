import { Routes } from "@angular/router";
import { logged, admin } from "./core";
export const routes: Routes = [
  {
    path: "login",
    loadComponent: () => import("./auth.page").then((m) => m.AuthPage),
    data: { mode: "login" },
  },
  {
    path: "registro",
    loadComponent: () => import("./auth.page").then((m) => m.AuthPage),
    data: { mode: "register" },
  },
  {
    path: "recuperar",
    loadComponent: () => import("./auth.page").then((m) => m.AuthPage),
    data: { mode: "recover" },
  },
  {
    path: "foro",
    loadComponent: () => import("./forum.page").then((m) => m.ForumPage),
    canActivate: [logged],
  },
  {
    path: "temas/nuevo",
    loadComponent: () => import("./editor.page").then((m) => m.EditorPage),
    canActivate: [logged],
  },
  {
    path: "temas/:id/editar",
    loadComponent: () => import("./editor.page").then((m) => m.EditorPage),
    canActivate: [logged],
  },
  {
    path: "temas/:id",
    loadComponent: () => import("./topic.page").then((m) => m.TopicPage),
    canActivate: [logged],
  },
  {
    path: "perfil",
    loadComponent: () => import("./profile.page").then((m) => m.ProfilePage),
    canActivate: [logged],
  },
  {
    path: "admin",
    loadComponent: () => import("./admin.page").then((m) => m.AdminPage),
    canActivate: [admin],
  },
  {
    path: "tienda",
    canActivate: [logged],
    loadComponent: () => import("./tienda.page").then((m) => m.TiendaPage),
  },
  {
    path: "gestion",
    canActivate: [admin],
    data: { gestion: true },
    loadComponent: () => import("./tienda.page").then((m) => m.TiendaPage),
  },
  { path: "", pathMatch: "full", redirectTo: "foro" },
  { path: "**", redirectTo: "foro" },
];
