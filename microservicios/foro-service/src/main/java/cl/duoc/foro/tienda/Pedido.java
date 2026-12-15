package cl.duoc.foro.tienda;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.*;

@Entity
@Table(
    name = "nx_pedidos",
    uniqueConstraints = @UniqueConstraint(columnNames = {"cliente", "referencia"}))
public class Pedido {
  @Id
  @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "orden")
  @SequenceGenerator(name = "orden", sequenceName = "nx_pedido_seq", allocationSize = 1)
  public Long id;

  @Column(nullable = false)
  public long cliente;

  @Column(nullable = false, length = 36)
  public String referencia;

  @Column(nullable = false, length = 20)
  public String estado = "PAGADO_SIMULADO";

  @Column(nullable = false)
  public long total;

  @Column(nullable = false)
  public LocalDateTime fecha = LocalDateTime.now();

  @ElementCollection(fetch = FetchType.EAGER)
  @CollectionTable(name = "nx_detalles", joinColumns = @JoinColumn(name = "pedido_id"))
  @OrderBy("productoId ASC")
  public List<Detalle> detalles = new ArrayList<>();

  @Embeddable
  public static class Detalle {
    @Column(name = "producto_id", nullable = false)
    public long productoId;

    @Column(nullable = false, length = 80)
    public String nombre;

    @Column(nullable = false)
    public long precio;

    @Column(nullable = false)
    public int cantidad;

    protected Detalle() {}

    Detalle(Producto p, int n) {
      productoId = p.id;
      nombre = p.nombre;
      precio = p.precio;
      cantidad = n;
    }
  }
}
