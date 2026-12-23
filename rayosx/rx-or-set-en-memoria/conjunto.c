#include <stdint.h>

enum { COPIAS = 4 };

struct etiqueta {
  uint32_t copia;
  uint32_t numero;      // el primero que pone una copia es el 1
};

struct alta {
  char cosa[8];
  struct etiqueta etiqueta;
};

struct conjunto {
  uint32_t visto[COPIAS];   // por qué número de cada copia vamos
  struct alta altas[2];
};

// La copia 0 puso el pan y la 2 la leche. De la 1 se han visto tres
// cosas, y ya no queda ninguna.
const struct conjunto lista = {
  .visto = {1, 3, 1, 0},
  .altas = {{"pan", {0, 1}}, {"leche", {2, 1}}},
};

// Si la conoce y ya no la tiene, es que se ha quitado.
bool conoce(const struct conjunto *otro, struct etiqueta una) {
  return una.numero <= otro->visto[una.copia];
}

// Mezclar dos vectores, o dos contadores, es quedarse con el mayor.
void mezcla(uint32_t mio[restrict COPIAS],
            const uint32_t suyo[restrict COPIAS]) {
  for (int i = 0; i < COPIAS; i++)
    mio[i] = suyo[i] > mio[i] ? suyo[i] : mio[i];
}
