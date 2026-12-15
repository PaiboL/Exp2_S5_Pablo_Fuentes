const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
(async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROME_BIN
      ? { executablePath: process.env.CHROME_BIN }
      : {}),
    args: ["--disable-dev-shm-usage"],
  });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  let checks = [];
  let errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  const check = (x) => {
    checks.push(x);
    console.log("OK " + x);
  };
  const login = async (email, password) => {
    await page.goto("http://127.0.0.1:4200/login");
    await page.locator("#email").fill(email);
    await page.locator("#password").fill(password);
    await page
      .getByRole("button", { name: "Entrar al foro", exact: true })
      .click();
    await page.waitForURL("**/foro");
    await page
      .getByRole("heading", { name: "Conversaciones", exact: true })
      .waitFor();
  };
  try {
    await page.goto("http://127.0.0.1:4200/registro");
    await page.locator("#nombre").fill("Prueba Navegador");
    await page.locator("#email").fill("navegador@foro.local");
    await page.locator("#password").fill("Navegador2026!");
    await page.locator("#confirm").fill("Navegador2026!");
    await page
      .getByRole("button", { name: "Crear cuenta", exact: true })
      .click();
    await page.getByText("Cuenta creada. Ya puedes iniciar sesión.").waitFor();
    check("Registro desde formulario Angular");
    await login("navegador@foro.local", "Navegador2026!");
    check("Inicio de sesión y catálogo de cinco categorías");
    for (const width of [375, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.locator(".category-item").nth(5).waitFor();
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        )
      )
        throw Error("Desborde horizontal " + width);
      await page.screenshot({
        path: "evidencias/foro-" + width + ".png",
        fullPage: true,
      });
      check("Diseño sin desborde a " + width + " px");
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.getByRole("link", { name: "+ Publicar un tema" }).click();
    await page.locator("#titulo").fill("Prueba visual de foro Nexo");
    await page.locator("#categoria").selectOption({ label: "Programacion" });
    await page
      .locator("#contenido")
      .fill(
        "Esta conversación comprueba la integración real entre Angular y el servicio de foro.",
      );
    await page
      .getByRole("button", { name: "Publicar tema", exact: true })
      .click();
    await page
      .getByRole("heading", { name: "Prueba visual de foro Nexo", exact: true })
      .waitFor();
    let topicURL = page.url();
    check("Creación de tema persistido mediante API");
    await page
      .locator("#comentario")
      .fill("Respuesta publicada desde la interfaz.");
    await page.getByRole("button", { name: "Responder", exact: true }).click();
    await page
      .getByText("Respuesta publicada desde la interfaz.", { exact: true })
      .waitFor();
    await page
      .getByRole("button", { name: "Editar comentario", exact: true })
      .click();
    await page
      .locator("#comentario")
      .fill("Respuesta editada desde la interfaz.");
    await page
      .getByRole("button", { name: "Guardar respuesta", exact: true })
      .click();
    await page
      .getByText("Respuesta editada desde la interfaz.", { exact: true })
      .waitFor();
    check("Creación y edición de comentario");
    await page.getByRole("link", { name: "Editar tema", exact: true }).click();
    await page.locator("#titulo").fill("Tema actualizado en navegador");
    await page
      .getByRole("button", { name: "Guardar cambios", exact: true })
      .click();
    await page
      .getByRole("heading", {
        name: "Tema actualizado en navegador",
        exact: true,
      })
      .waitFor();
    check("Edición de tema");
    await page.getByRole("link", { name: "Mi perfil", exact: true }).click();
    await page.locator("#perfil-nombre").fill("Perfil actualizado");
    await page
      .getByRole("button", { name: "Guardar perfil", exact: true })
      .click();
    await page.getByText("Perfil actualizado.", { exact: true }).waitFor();
    check("Modificación de perfil");
    await page.goto("http://127.0.0.1:4200/admin");
    await page.waitForURL("**/foro");
    check("Guard de administración rechaza miembro");
    await page.getByRole("button", { name: "Salir", exact: true }).click();
    await login("admin@foro.local", "ForoDemo2026!");
    await page
      .getByRole("link", { name: "Administración", exact: true })
      .click();
    const row = page
      .locator(".admin-row")
      .filter({
        has: page.getByRole("heading", {
          name: "Tema actualizado en navegador",
          exact: true,
        }),
      });
    await row.getByRole("button", { name: "Bloquear tema" }).click();
    await page.locator("#motivo").fill("Prueba de moderación desde navegador");
    await page.getByRole("button", { name: "Confirmar bloqueo" }).click();
    await page.getByText("Contenido bloqueado.", { exact: true }).waitFor();
    await page.screenshot({
      path: "evidencias/moderacion.png",
      fullPage: true,
    });
    check("Administrador bloquea tema a través del tercer servicio");
    await page.goto(topicURL);
    await page
      .getByRole("alert")
      .filter({ hasText: "Tema no disponible" })
      .waitFor();
    check("Tema bloqueado no se expone por enlace directo");
    await page.goto("http://127.0.0.1:4200/admin");
    await page.getByRole("button", { name: "Moderación", exact: true }).click();
    await page
      .locator("article")
      .filter({ hasText: "Prueba de moderación desde navegador" })
      .getByRole("button", { name: "Restaurar contenido" })
      .click();
    await page
      .getByText("Estado de moderación actualizado.", { exact: true })
      .waitFor();
    check("Restauración de contenido");
    await page.getByRole("button", { name: "Categorías", exact: true }).click();
    await page.locator("#cat-nombre").fill("Categoría de navegador");
    await page.locator("#cat-desc").fill("Validación funcional del panel");
    await page.getByRole("button", { name: "Guardar categoría" }).click();
    await page
      .getByRole("heading", { name: "Categoría de navegador", exact: true })
      .waitFor();
    await page
      .locator(".admin-row")
      .filter({ hasText: "Categoría de navegador" })
      .getByRole("button", { name: "Eliminar", exact: true })
      .click();
    await page.getByText("Categoría eliminada.", { exact: true }).waitFor();
    check("Administración de categorías");
    await page.goto(topicURL);
    await page
      .getByRole("button", { name: "Eliminar comentario", exact: true })
      .click();
    await page
      .getByText("Respuesta editada desde la interfaz.", { exact: true })
      .waitFor({ state: "hidden" });
    await page
      .getByRole("button", { name: "Eliminar tema", exact: true })
      .click();
    await page.waitForURL("**/foro");
    check("Eliminación de comentario y tema");
    await page.getByRole("button", { name: "Salir", exact: true }).click();
    await page.getByRole("link", { name: "Olvidé mi contraseña" }).click();
    await page
      .getByRole("heading", { name: "Recupera tu acceso", exact: true })
      .waitFor();
    await page.locator("#email").fill("navegador@foro.local");
    await page.getByRole("button", { name: "Enviar instrucciones" }).click();
    await page.locator("#token").waitFor();
    const r = await page.request.get("http://127.0.0.1:4200/__qa/mail-token");
    const token = (await r.json()).token;
    await page.locator("#token").fill(token);
    await page.locator("#password").fill("CambioNavegador2026!");
    await page.locator("#confirm").fill("CambioNavegador2026!");
    await page.getByRole("button", { name: "Cambiar contraseña" }).click();
    await page
      .getByText("Contraseña actualizada. Ya puedes iniciar sesión.")
      .waitFor();
    await login("navegador@foro.local", "CambioNavegador2026!");
    check(
      "Recuperación con correo local, cambio e inicio con nueva contraseña",
    );
    await require('./tienda.cjs')(page,check,login);
    if (errors.length) throw Error(errors.join("\n"));
    check("Sin errores JavaScript no controlados");
    fs.writeFileSync(
      "evidencias/10_navegador.json",
      JSON.stringify(
        {
          entorno: "Chromium headless, backend H2 demo, HTTP real",
          checks,
          errors,
        },
        null,
        2,
      ),
    );
  } catch (e) {
    await page.screenshot({path:"evidencias/fallo-local.png"}); throw e;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
