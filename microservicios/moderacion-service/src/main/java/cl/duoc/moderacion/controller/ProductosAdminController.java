package cl.duoc.moderacion.controller;

import cl.duoc.moderacion.error.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.*;

@RestController
@RequestMapping("/api/gestion")
@PreAuthorize("hasRole('ADMIN')")
public class ProductosAdminController {
  private final RestClient client;

  public ProductosAdminController(@Value("${app.foro-url}") String url) {
    var f = new SimpleClientHttpRequestFactory();
    f.setConnectTimeout(Duration.ofSeconds(3));
    f.setReadTimeout(Duration.ofSeconds(8));
    client = RestClient.builder().baseUrl(url).requestFactory(f).build();
  }

  public record Ficha(
      @NotBlank @Size(max = 80) String nombre,
      @NotBlank @Size(max = 250) String descripcion,
      @NotNull @Pattern(regexp = "libro|cuaderno|taza|bolso|lapices|agenda") String imagen,
      @Min(1) @Max(99999999) long precio,
      @Min(0) @Max(99999) int stock,
      @PositiveOrZero Long version) {}

  public record Entrega(@NotNull @Pattern(regexp = "LISTO|ENTREGADO") String estado) {}

  private ResponseEntity<Object> ejecutar(
      HttpMethod metodo, String ruta, String token, Object valor) {
    try {
      var req =
          client
              .method(metodo)
              .uri("/api/inventario/" + ruta)
              .header(HttpHeaders.AUTHORIZATION, token);
      if (valor != null) req.body(valor);
      var result = req.retrieve().toEntity(Object.class);
      return ResponseEntity.status(result.getStatusCode()).body(result.getBody());
    } catch (HttpClientErrorException e) {
      throw new ApiException(
          e.getStatusCode().value(),
          e.getStatusCode().value() == 409
              ? "Conflicto de inventario, nombre o estado. Actualiza los datos."
              : "Operación de inventario rechazada");
    } catch (RestClientException e) {
      throw new ApiException(503, "No se pudo contactar al servicio comercial");
    }
  }

  @GetMapping("/productos")
  public Object catalogo(@RequestHeader("Authorization") String t) {
    return ejecutar(HttpMethod.GET, "productos", t, null);
  }

  @PostMapping("/productos")
  public Object alta(@RequestHeader("Authorization") String t, @Valid @RequestBody Ficha f) {
    if (f.version() != null) throw new ApiException(400, "Un artículo nuevo no tiene versión");
    return ejecutar(HttpMethod.POST, "productos", t, f);
  }

  @PutMapping("/productos/{id}")
  public Object cambio(
      @RequestHeader("Authorization") String t,
      @PathVariable long id,
      @Valid @RequestBody Ficha f) {
    if (f.version() == null) throw new ApiException(400, "Falta la versión del inventario");
    return ejecutar(HttpMethod.PUT, "productos/" + id, t, f);
  }

  @DeleteMapping("/productos/{id}")
  public Object baja(@RequestHeader("Authorization") String t, @PathVariable long id) {
    return ejecutar(HttpMethod.DELETE, "productos/" + id, t, null);
  }

  @GetMapping("/pedidos")
  public Object pedidos(@RequestHeader("Authorization") String t) {
    return ejecutar(HttpMethod.GET, "pedidos", t, null);
  }

  @PutMapping("/pedidos/{id}")
  public Object despachar(
      @RequestHeader("Authorization") String t,
      @PathVariable long id,
      @Valid @RequestBody Entrega e) {
    return ejecutar(HttpMethod.PUT, "pedidos/" + id, t, e);
  }
}
