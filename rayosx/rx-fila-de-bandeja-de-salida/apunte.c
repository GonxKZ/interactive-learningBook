#include <stdint.h>
#include <string.h>
#include <unistd.h>

struct reserva {      // el cambio
  uint64_t numero;
  char asiento[4];
  uint32_t euros;
};

struct mensaje {      // la fila de la bandeja de salida
  uint64_t numero;
  uint8_t que;        // 1, reservada; 2, cancelada
  uint64_t reserva;
};

struct apunte {       // lo que va al registro de la base de datos
  uint32_t largo;
  uint32_t suma;
  struct reserva cambio;
  struct mensaje bandeja;
};

uint32_t suma_de(const void *bytes, uint32_t largo);

int confirma(int registro, uint64_t mensaje, const struct reserva *nueva) {
  struct apunte uno = {
    .largo = sizeof uno,
    .cambio = *nueva,
    .bandeja = {.numero = mensaje, .que = 1, .reserva = nueva->numero},
  };
  uno.suma = suma_de(&uno.cambio, sizeof uno - 8);
  if (write(registro, &uno, sizeof uno) != sizeof uno) return -1;
  return fdatasync(registro);
}
