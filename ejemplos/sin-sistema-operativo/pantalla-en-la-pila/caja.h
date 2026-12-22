enum { PARTICULAS = 256, FILAS = 64, COLUMNAS = 96 };

struct particula {
  int x;
  int v; // +1 o -1: aquí nadie está quieto
};

extern struct particula caja[PARTICULAS];

void dibujar(void);
void enviar(unsigned char puntos[FILAS][COLUMNAS]);
