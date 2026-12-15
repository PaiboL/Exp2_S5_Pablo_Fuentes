package cl.duoc.foro.tienda;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import cl.duoc.foro.error.ApiException;
import java.util.*;
import org.junit.jupiter.api.Test;

class ComercioUnitTest {
  private final Productos productos = mock(Productos.class);
  private final Pedidos pedidos = mock(Pedidos.class);
  private final Comercio servicio = new Comercio(productos, pedidos);

  private Producto nuevo() {
    Producto p = new Producto();
    p.id = 7L;
    p.precio = 3500;
    p.nombre = "Taza";
    p.stock = 3;
    p.version = 4L;
    when(productos.bloquear(7L)).thenReturn(Optional.of(p));
    return p;
  }

  private Comercio.Compra compra() {
    return new Comercio.Compra(UUID.randomUUID(), List.of(new Comercio.Linea(7L, 2, 3500)));
  }

  @Test
  void conservaLaInstantaneaDePrecio() {
    Producto p = nuevo();
    when(pedidos.saveAndFlush(any(Pedido.class))).thenAnswer(i -> i.getArgument(0));
    Pedido r = servicio.pagar(8, compra());
    p.precio = 4000;
    assertEquals(7000, r.total);
    assertEquals(3500, r.detalles.get(0).precio);
    assertEquals(1, p.stock);
  }

  @Test
  void retiradoNoSeVende() {
    Producto p = nuevo();
    p.activo = false;
    assertEquals(409, assertThrows(ApiException.class, () -> servicio.pagar(8, compra())).status);
    assertEquals(3, p.stock);
  }

  @Test
  void unaEdicionAntiguaNoSobrescribeLasVentas() {
    Producto p = nuevo();
    var datos = new Comercio.Ficha("Taza", "Verde", "taza", 3500, 9, 3L);
    assertThrows(ApiException.class, () -> servicio.guardar(7L, datos));
    assertEquals(3, p.stock);
  }

  @Test
  void unPedidoEntregadoNoRetrocede() {
    Pedido r = new Pedido();
    r.estado = "ENTREGADO";
    when(pedidos.findById(3L)).thenReturn(Optional.of(r));
    assertThrows(ApiException.class, () -> servicio.avanzar(3L, "LISTO"));
    assertEquals("ENTREGADO", r.estado);
  }

  @Test
  void elRetiroRespetaElHistorial() {
    Producto p = nuevo();
    servicio.retirar(7L);
    assertFalse(p.activo);
    verify(productos, never()).delete(any());
  }
}
