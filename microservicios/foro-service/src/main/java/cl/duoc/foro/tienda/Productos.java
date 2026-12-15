package cl.duoc.foro.tienda;

import jakarta.persistence.LockModeType;
import java.util.*;
import org.springframework.data.jpa.repository.*;

public interface Productos extends JpaRepository<Producto, Long> {
  List<Producto> findByActivoTrueOrderByIdAsc();

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select p from Producto p where p.id = ?1")
  Optional<Producto> bloquear(long id);
}
