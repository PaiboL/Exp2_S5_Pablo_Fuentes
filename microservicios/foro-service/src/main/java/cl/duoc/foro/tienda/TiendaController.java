package cl.duoc.foro.tienda;

import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class TiendaController {
  private final Comercio comercio;
  private final Productos productos;
  private final Pedidos pedidos;

  public TiendaController(Comercio c, Productos p, Pedidos o) {
    comercio = c;
    productos = p;
    pedidos = o;
  }

  @GetMapping("/productos")
  public Object catalogo() {
    return productos.findByActivoTrueOrderByIdAsc();
  }

  @GetMapping("/pedidos")
  public Object historial(Authentication a) {
    return pedidos.findByClienteOrderByIdDesc(Long.parseLong(a.getName()));
  }

  @PostMapping("/pedidos")
  @ResponseStatus(HttpStatus.CREATED)
  public Pedido pagar(@Valid @RequestBody Comercio.Compra compra, Authentication a) {
    return comercio.pagar(Long.parseLong(a.getName()), compra);
  }

  @PreAuthorize("hasRole('ADMIN')")
  @GetMapping("/inventario/productos")
  public Object todos() {
    return productos.findAll(Sort.by("id"));
  }

  @PreAuthorize("hasRole('ADMIN')")
  @PostMapping("/inventario/productos")
  @ResponseStatus(HttpStatus.CREATED)
  public Producto crear(@Valid @RequestBody Comercio.Ficha f) {
    return comercio.guardar(null, f);
  }

  @PreAuthorize("hasRole('ADMIN')")
  @PutMapping("/inventario/productos/{id}")
  public Producto editar(@PathVariable long id, @Valid @RequestBody Comercio.Ficha f) {
    return comercio.guardar(id, f);
  }

  @PreAuthorize("hasRole('ADMIN')")
  @DeleteMapping("/inventario/productos/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void retirar(@PathVariable long id) {
    comercio.retirar(id);
  }

  @PreAuthorize("hasRole('ADMIN')")
  @GetMapping("/inventario/pedidos")
  public Object pendientes() {
    return pedidos.findAll(Sort.by("id").descending());
  }

  public record Cambio(String estado) {}

  @PreAuthorize("hasRole('ADMIN')")
  @PutMapping("/inventario/pedidos/{id}")
  public Pedido preparar(@PathVariable long id, @RequestBody Cambio c) {
    return comercio.avanzar(id, c.estado());
  }
}
