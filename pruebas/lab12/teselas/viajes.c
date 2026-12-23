// Un producto de matrices para que cachegrind cuente los fallos de su caché.
//
// Cada número está solo en una línea de 64 bytes, porque en la mesa los números viajan de uno en uno. El lado,
// las teselas y el orden de los bucles son constantes de compilación: así los contadores caben en los registros y
// en la caché no entra nada que no sea un número de las matrices. `contrastar.ts` comprueba que es así.
#include <stdio.h>
#include <valgrind/cachegrind.h>

typedef struct {
  _Alignas(64) double valor;
} Numero;

static volatile Numero a[LADO][LADO], b[LADO][LADO], c[LADO][LADO];

#define SALTA(letra, desde, hasta, paso) for (long letra = desde; letra < (hasta); letra += paso)

int main(void) {
  for (int i = 0; i < LADO; i++) {
    for (int j = 0; j < LADO; j++) {
      a[i][j].valor = i + j;
      b[i][j].valor = i - j;
    }
  }

  CACHEGRIND_START_INSTRUMENTATION;
#if TESELA == 1
  SALTA(F1, 0, LADO, 1) SALTA(F2, 0, LADO, 1) SALTA(F3, 0, LADO, 1) {
#else
  SALTA(T1, 0, LADO, TESELA) SALTA(T2, 0, LADO, TESELA) SALTA(T3, 0, LADO, TESELA)
  SALTA(F3, T3, T3 + TESELA, 1) SALTA(F1, T1, T1 + TESELA, 1) SALTA(F2, T2, T2 + TESELA, 1) {
#endif
    // En este orden, el mismo en que los usa la mesa.
    const double de_a = a[i][k].valor;
    const double de_b = b[k][j].valor;
    c[i][j].valor += de_a * de_b;
  }
  CACHEGRIND_STOP_INSTRUMENTATION;

  double suma = 0;
  for (int i = 0; i < LADO; i++)
    for (int j = 0; j < LADO; j++) suma += c[i][j].valor;
  printf("%.0f\n", suma);
  return 0;
}
