// Sumar los mismos números en orden o barajados: las mismas sumas y distinto tiempo.
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { VECES = 9 };

unsigned semilla = 2026;

int azar(int tope) {
  semilla = semilla * 1103515245u + 12345u;
  unsigned alto = semilla / 65536u;
  semilla = semilla * 1103515245u + 12345u;
  return (int)((alto * 65536u + semilla / 65536u) % (unsigned)tope);
}

void barajar(int orden[], int n) {
  for (int i = n - 1; i > 0; i--) {
    int j = azar(i + 1);
    int cambio = orden[i];
    orden[i] = orden[j];
    orden[j] = cambio;
  }
}

// region: sumar
long sumar(const int numeros[], const int orden[], int n) {
  long suma = 0;
  for (int i = 0; i < n; i++) {
    suma += numeros[orden[i]];
  }
  return suma;
}
// endregion

// Nanosegundos por número en la más rápida de varias pasadas.
double cronometrar(const int numeros[], const int orden[], int n, long *suma) {
  double mejor = 1e9;
  int pasadas = 1 + 16777216 / n; // las listas cortas se suman muchas veces
  for (int v = 0; v < VECES; v++) {
    clock_t antes = clock();
    for (int p = 0; p < pasadas; p++) {
      *suma += sumar(numeros, orden, n);
    }
    double ns = (double)(clock() - antes) / CLOCKS_PER_SEC * 1e9 / pasadas / n;
    if (ns < mejor) {
      mejor = ns;
    }
  }
  return mejor;
}

int main(void) {
  printf("  numeros   en orden   barajados   veces\n");
  for (int n = 4096; n <= 67108864; n *= 4) {
    int *numeros = malloc((size_t)n * sizeof(int));
    int *orden = malloc((size_t)n * sizeof(int));
    if (numeros == nullptr || orden == nullptr) {
      return 1;
    }
    for (int i = 0; i < n; i++) {
      numeros[i] = i % 10;
      orden[i] = i;
    }
    long suma_en_orden = 0;
    double en_orden = cronometrar(numeros, orden, n, &suma_en_orden);
    barajar(orden, n);
    long suma_barajada = 0;
    double barajados = cronometrar(numeros, orden, n, &suma_barajada);
    if (suma_en_orden != suma_barajada) {
      return 1;
    }
    printf("%9d  %6.2f ns   %6.2f ns   %5.1f\n", n, en_orden, barajados, barajados / en_orden);
    free(numeros);
    free(orden);
  }
  return 0;
}
