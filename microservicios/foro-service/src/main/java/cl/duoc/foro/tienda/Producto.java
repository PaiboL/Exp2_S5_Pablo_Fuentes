package cl.duoc.foro.tienda;

import jakarta.persistence.*;

@Entity
@Table(name = "nx_productos")
public class Producto {
  @Id
  @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "prod")
  @SequenceGenerator(
      name = "prod",
      sequenceName = "nx_producto_seq",
      allocationSize = 1,
      initialValue = 100)
  public Long id;

  @Column(nullable = false, length = 80, unique = true)
  public String nombre;

  @Column(nullable = false, length = 250)
  public String descripcion;

  @Column(nullable = false, length = 20)
  public String imagen;

  @Column(nullable = false)
  public long precio;

  @Column(nullable = false)
  public int stock;

  @Column(nullable = false)
  @Convert(converter = org.hibernate.type.NumericBooleanConverter.class)
  public boolean activo = true;

  @Version public Long version;
}
