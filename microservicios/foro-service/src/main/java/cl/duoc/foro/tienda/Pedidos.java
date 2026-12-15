package cl.duoc.foro.tienda;

import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

public interface Pedidos extends JpaRepository<Pedido, Long> {
  List<Pedido> findByClienteOrderByIdDesc(long cliente);

  Optional<Pedido> findByClienteAndReferencia(long cliente, String referencia);
}
