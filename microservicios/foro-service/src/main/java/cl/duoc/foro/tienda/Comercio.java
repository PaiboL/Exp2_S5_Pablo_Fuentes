package cl.duoc.foro.tienda;

import cl.duoc.foro.error.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class Comercio {
  private final Productos productos;
  private final Pedidos pedidos;

  public Comercio(Productos productos, Pedidos pedidos) {
    this.productos = productos;
    this.pedidos = pedidos;
  }

  public record Linea(
      @Positive long productoId, @Min(1) @Max(99) int cantidad, @Positive long precio) {}

  public record Compra(
      @NotNull UUID referencia, @NotEmpty @Size(max = 30) List<@Valid @NotNull Linea> lineas) {}

  public record Ficha(
      @NotBlank @Size(max = 80) String nombre,
      @NotBlank @Size(max = 250) String descripcion,
      @NotNull @Pattern(regexp = "libro|cuaderno|taza|bolso|lapices|agenda") String imagen,
      @Min(1) @Max(99999999) long precio,
      @Min(0) @Max(99999) int stock,
      @PositiveOrZero Long version) {}

  private Producto tomar(long id) {
    return productos.bloquear(id).orElseThrow(() -> new ApiException(404, "Producto inexistente"));
  }

  public Producto guardar(Long id, Ficha f) {
    Producto p = id == null ? new Producto() : tomar(id);
    if (!Objects.equals(p.version, f.version()))
      throw new ApiException(409, "El inventario cambió. Actualiza el catálogo antes de editar.");
    p.nombre = f.nombre().strip();
    p.descripcion = f.descripcion().strip();
    p.imagen = f.imagen();
    p.precio = f.precio();
    p.stock = f.stock();
    p.activo = true;
    return productos.saveAndFlush(p);
  }

  public void retirar(long id) {
    tomar(id).activo = false;
  }

  public Pedido pagar(long cliente, Compra compra) {
    String ref = compra.referencia().toString();
    var lineas = new TreeMap<Long, Linea>();
    for (Linea l : compra.lineas())
      if (lineas.put(l.productoId(), l) != null)
        throw new ApiException(400, "Producto repetido en el pedido");
    var previo = pedidos.findByClienteAndReferencia(cliente, ref);
    if (previo.isPresent()) {
      Pedido p = previo.get();
      if (p.detalles.size() != lineas.size()
          || p.detalles.stream()
              .anyMatch(
                  d ->
                      !new Linea(d.productoId, d.cantidad, d.precio)
                          .equals(lineas.get(d.productoId))))
        throw new ApiException(409, "La referencia ya fue utilizada en otra compra");
      return p;
    }
    Pedido pedido = new Pedido();
    pedido.cliente = cliente;
    pedido.referencia = ref;
    // El orden fijo evita que dos carritos bloqueen los mismos artículos en orden inverso.
    for (Linea l : lineas.values()) {
      Producto p = tomar(l.productoId());
      if (!p.activo || p.stock < l.cantidad())
        throw new ApiException(
            409, "Stock insuficiente o producto retirado. Actualiza el catálogo.");
      if (p.precio != l.precio())
        throw new ApiException(409, "Cambió el precio. Actualiza el catálogo antes de confirmar.");
      p.stock -= l.cantidad();
      pedido.total += p.precio * l.cantidad();
      pedido.detalles.add(new Pedido.Detalle(p, l.cantidad()));
    }
    return pedidos.saveAndFlush(pedido);
  }

  public Pedido avanzar(long id, String estado) {
    Pedido p = pedidos.findById(id).orElseThrow(() -> new ApiException(404, "Pedido inexistente"));
    String siguiente = Map.of("PAGADO_SIMULADO", "LISTO", "LISTO", "ENTREGADO").get(p.estado);
    if (siguiente == null || !siguiente.equals(estado))
      throw new ApiException(409, "Transición de pedido no permitida");
    p.estado = estado;
    return p;
  }
}
