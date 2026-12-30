#include <stdint.h>

enum : uint8_t { VIVO, SOSPECHOSO, CAIDO };
enum : uint8_t { PREGUNTA, PREGUNTA_POR_MI, CONTESTA };

struct noticia {
  uint32_t direccion;
  uint32_t vida;        // sube cada vez que desmiente una sospecha
  uint16_t puerto;
  uint8_t estado;
};

struct sondeo {
  uint8_t que;
  uint8_t noticias;     // cuántas van llenas
  uint16_t turno;       // para saber a qué pregunta contesta
  struct noticia lleva[6];
};

// Si lo que acaba de llegar cambia lo que sabíamos de esa máquina.
bool manda(const struct noticia *nueva, const struct noticia *vieja) {
  if (vieja->estado == CAIDO) return false;
  if (nueva->estado == CAIDO) return true;
  if (nueva->vida != vieja->vida) return nueva->vida > vieja->vida;
  return nueva->estado > vieja->estado;
}

void apunta(struct sondeo *sale, struct noticia una) {
  if (sale->noticias < 6) sale->lleva[sale->noticias++] = una;
}
