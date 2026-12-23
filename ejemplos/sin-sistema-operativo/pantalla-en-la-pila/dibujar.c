#include "caja.h"

void dibujar(void) {
  unsigned char puntos[FILAS][COLUMNAS];
  for (int fila = 0; fila < FILAS; fila++) {
    for (int columna = 0; columna < COLUMNAS; columna++) {
      puntos[fila][columna] = 0;
    }
  }
  for (int i = 0; i < PARTICULAS; i++) {
    puntos[i % FILAS][caja[i].x] = 1;
  }
  enviar(puntos);
}
