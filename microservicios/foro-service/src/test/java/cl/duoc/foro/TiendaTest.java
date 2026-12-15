package cl.duoc.foro;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("demo")
@Transactional
class TiendaTest {
  @Autowired MockMvc mvc;
  private final org.springframework.test.web.servlet.request.RequestPostProcessor miembro =
      jwt().jwt(j -> j.subject("3")).authorities(new SimpleGrantedAuthority("ROLE_MEMBER"));
  private static final String ITEM =
      """
      {"productoId":1,"cantidad":2,"precio":5990}
      """;

  private org.springframework.test.web.servlet.ResultActions comprar(String items)
      throws Exception {
    return mvc.perform(
        post("/api/pedidos")
            .with(miembro)
            .contentType("application/json")
            .content(
                """
                {"referencia":"456aa745-415c-4e4c-aee3-16de075f5d1b","lineas":[%s]}
                """
                    .formatted(items)));
  }

  @Test
  void muestraSeisProductos() throws Exception {
    mvc.perform(get("/api/productos").with(miembro)).andExpect(jsonPath("$.length()").value(6));
  }

  @Test
  void evitaDobleCobro() throws Exception {
    for (int i = 0; i < 2; i++)
      comprar(ITEM).andExpect(status().isCreated()).andExpect(jsonPath("$.total").value(11980));
    mvc.perform(get("/api/productos").with(miembro)).andExpect(jsonPath("$[0].stock").value(22));
    mvc.perform(get("/api/pedidos").with(miembro)).andExpect(jsonPath("$.length()").value(1));
  }

  @Test
  void historialPrivado() throws Exception {
    comprar(ITEM).andExpect(status().isCreated());
    mvc.perform(get("/api/pedidos").with(jwt().jwt(j -> j.subject("2"))))
        .andExpect(jsonPath("$.length()").value(0));
  }

  @Test
  void rechazaCambioDePrecio() throws Exception {
    comprar(ITEM.replace("5990", "10")).andExpect(status().isConflict());
  }

  @Test
  void rechazaCantidadCero() throws Exception {
    comprar(ITEM.replace(":2", ":0")).andExpect(status().isBadRequest());
  }

  @Test
  void noAceptaDuplicados() throws Exception {
    comprar(ITEM + "," + ITEM).andExpect(status().isBadRequest());
  }

  @Test
  void impideGestionAlMiembro() throws Exception {
    mvc.perform(delete("/api/inventario/productos/1").with(miembro))
        .andExpect(status().isForbidden());
  }

  @Test
  void rechazaSinStock() throws Exception {
    comprar(ITEM.replace(":2", ":30")).andExpect(status().isConflict());
  }

  @Test
  void unaReferenciaNoPermiteCambiarElCarrito() throws Exception {
    comprar(ITEM).andExpect(status().isCreated());
    comprar(ITEM.replace(":2", ":3")).andExpect(status().isConflict());
  }
}
