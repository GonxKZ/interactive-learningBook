/**
 * El programa que se enseña y se ejecuta: el mismo `particulas.c` de los ejemplos del capítulo. Una prueba
 * comprueba que los dos son iguales letra por letra.
 */
export const PROGRAMA = String.raw`// Partículas en una caja de una dimensión: el mismo cálculo que en papel.
#include <stdio.h>

#define ANCHO 10 // casillas de la caja, de la 0 a la 9

struct particula {
  int x; // posición
  int v; // velocidad: +1 o -1
};

// Declaraciones sin cuerpo: los cuerpos están debajo de main.
int paso(struct particula *p);
void dibujar(const struct particula caja[], int n, char fila[]);
struct particula *buscar(struct particula caja[], int n, int x);

int main(void) {
  struct particula caja[] = {{0, 1}, {3, -1}, {7, 1}, {9, -1}};
  int n = sizeof caja / sizeof caja[0];
  const int pasos = 10;
  unsigned rebotes = 0u;
  char fila[ANCHO + 1]; // una letra por casilla y el cero del final

  for (int t = 0; t < pasos; t++) {
    dibujar(caja, n, fila);
    printf("t=%d %s\n", t, fila);
    for (int i = 0; i < n; i++) {
      rebotes += paso(&caja[i]);
    }
  }

  int suma = 0;
  unsigned huella = 0u;
  for (int i = 0; i < n; i++) {
    suma += caja[i].x;
    huella = huella * 31u + (unsigned)caja[i].x;
  }
  printf("%u rebotes; huella del estado final: %x\n", rebotes, huella);
  printf("suma %d: %d entre %d da %d y sobran %d\n", suma, suma, n, suma / n, suma % n);
  double media = (double)suma / n;
  printf("posicion media %f, truncada %d\n", media, (int)media);

  int donde = 1;
  struct particula *p = buscar(caja, n, donde);
  if (p != nullptr) {
    printf("en la casilla %d hay una que va hacia %c\n", donde, p->v > 0 ? '>' : '<');
  } else {
    printf("la casilla %d esta vacia\n", donde);
  }

  int *px = &caja[0].x;
  *px = 0;
  printf("caja[0] esta en %p y su x vale ahora %d\n", (void *)&caja[0], caja[0].x);
  return 0;
}

// Avanza una partícula; si se saldría de la caja, cambia de sentido y avanza hacia el otro lado.
int paso(struct particula *p) {
  int nueva = p->x + p->v;
  if (nueva < 0 || nueva >= ANCHO) {
    p->v = -p->v;
    p->x = p->x + p->v;
    return 1; // ha rebotado
  }
  p->x = nueva;
  return 0;
}

// Escribe en fila la caja vista desde arriba: '.' en las casillas vacías y 'o' donde hay alguien.
void dibujar(const struct particula caja[], int n, char fila[]) {
  for (int casilla = 0; casilla < ANCHO; casilla++) {
    fila[casilla] = '.';
  }
  for (int i = 0; i < n; i++) {
    fila[caja[i].x] = 'o';
  }
  fila[ANCHO] = '\0'; // el cero que marca el final del texto
}

// Devuelve la primera partícula que está en la casilla x, o nullptr si no hay ninguna.
struct particula *buscar(struct particula caja[], int n, int x) {
  int i = 0;
  while (i < n && caja[i].x != x) {
    i++;
  }
  if (i == n) {
    return nullptr;
  }
  return &caja[i];
}
`;

export interface Cambios {
  /** En qué casilla busca `main`, en la línea 42. */
  readonly donde: number;
  /** El orden de las dos preguntas del `while` de `buscar`, en la línea 82. */
  readonly preguntas: 'en-orden' | 'al-reves';
}

const EN_ORDEN = 'while (i < n && caja[i].x != x)';
const AL_REVES = 'while (caja[i].x != x && i < n)';

/** El programa con lo que el lector haya cambiado, escrito como lo escribiría él. */
export function conCambios({ donde, preguntas }: Cambios): string {
  const buscando = PROGRAMA.replace('int donde = 1;', `int donde = ${String(donde)};`);
  return preguntas === 'en-orden' ? buscando : buscando.replace(EN_ORDEN, AL_REVES);
}
