module.exports = async function tienda(page, check, login) {
  const boton = (name) => page.getByRole("button", { name, exact: true });
  const enlace = (name) => page.getByRole("link", { name, exact: true });
  await enlace("Tienda").click();
  const tarjeta = page
    .locator("article.producto, article:has(.product)")
    .filter({ hasText: "Cuaderno de laboratorio" })
    .first();
  await tarjeta.waitFor();
  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() =>
      Promise.all([...document.images].map((i) => i.decode())),
    );
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
    )
      throw Error("Desborde en tienda");
    await page.screenshot({
      path: "evidencias/tienda-" + width + ".png",
      fullPage: true,
    });
    check("Tienda sin desborde y con imágenes a " + width + " px");
  }
  await page.locator("#busqueda").fill("cuaderno");
  if ((await page.locator(".product").count()) !== 1)
    throw Error("Filtro de tienda");
  await tarjeta.getByRole("button", { name: "Agregar al carrito" }).click();
  await boton("Agregar una unidad de Cuaderno de laboratorio").click();
  await boton("Simular pago").click();
  await page.getByText("Pago simulado exitoso").waitFor();
  await page.getByText(/Total .*11.980 CLP/).waitFor();
  await page.screenshot({ path: "evidencias/pago.png", fullPage: true });
  check("Búsqueda, dos unidades y pago simulado por 11.980 CLP");
  await page.reload();
  await page
    .locator(".order")
    .filter({ hasText: "Cuaderno de laboratorio" })
    .first()
    .waitFor();
  check("Historial tras recargar la página");
  await boton("Salir").click();
  await login("admin@foro.local", "ForoDemo2026!");
  await enlace("Inventario").click();
  await page.locator(".product").first().waitFor();
  await page.locator("#nombreProd").fill("Cuaderno de campo QA");
  await page.locator("#descProd").fill("Edición de prueba");
  await boton("Guardar producto").click();
  const item = page
    .locator(".product")
    .filter({ hasText: "Cuaderno de campo QA" });
  await item.getByText("Editar", { exact: true }).click();
  await page.locator("#precioProd").fill("8200");
  await boton("Guardar producto").click();
  await item.getByText("$8.200", { exact: true }).waitFor();
  await item.getByText("Retirar", { exact: true }).click();
  await item.getByText("Retirado", { exact: true }).waitFor();
  check("Administrador crea, modifica y retira un producto");
  const pedido = page
    .locator(".order")
    .filter({ hasText: "Cuaderno de laboratorio" })
    .first();
  await pedido.getByText("Marcar listo").click();
  await pedido.getByText("Confirmar entrega").click();
  await pedido.getByText("Entregado", { exact: true }).waitFor();
  await page.screenshot({ path: "evidencias/inventario.png", fullPage: true });
  check("Preparación y entrega del pedido por el administrador");
};
