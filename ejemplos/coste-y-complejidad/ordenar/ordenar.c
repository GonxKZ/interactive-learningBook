// Ordenar por inserción y ordenar por mezcla, contando comparaciones.
#include <stdio.h>

enum { MAXIMO = 32000 };

long comparaciones = 0;

// region: insercion
void insertar(int a[], int n) {
  for (int i = 1; i < n; i++) {
    int x = a[i];
    int j = i;
    while (j > 0) {
      comparaciones++;
      if (a[j - 1] <= x) {
        break;
      }
      a[j] = a[j - 1];
      j--;
    }
    a[j] = x;
  }
}
// endregion

// region: mezcla
void mezclar(int a[], int n) {
  static int copia[MAXIMO];
  if (n < 2) {
    return;
  }
  int mitad = n / 2;
  mezclar(a, mitad);
  mezclar(a + mitad, n - mitad);
  for (int i = 0; i < n; i++) {
    copia[i] = a[i];
  }
  int izquierda = 0;
  int derecha = mitad;
  for (int i = 0; i < n; i++) {
    if (izquierda < mitad && derecha < n) {
      comparaciones++;
    }
    if (derecha == n || (izquierda < mitad && copia[izquierda] <= copia[derecha])) {
      a[i] = copia[izquierda];
      izquierda++;
    } else {
      a[i] = copia[derecha];
      derecha++;
    }
  }
}
// endregion

unsigned semilla = 2026;

int azar(void) {
  semilla = semilla * 1103515245u + 12345u;
  return (int)(semilla / 65536u);
}

enum entrada { ORDENADA, AL_AZAR, AL_REVES };

// Llena a con n números en el orden pedido. Los del azar son siempre los mismos.
void preparar(int a[], int n, enum entrada orden) {
  semilla = 2026;
  comparaciones = 0;
  for (int i = 0; i < n; i++) {
    switch (orden) {
      case ORDENADA:
        a[i] = i;
        break;
      case AL_AZAR:
        a[i] = azar();
        break;
      case AL_REVES:
        a[i] = n - i;
        break;
    }
  }
}

long contar_insercion(int n, enum entrada orden) {
  static int a[MAXIMO];
  preparar(a, n, orden);
  insertar(a, n);
  return comparaciones;
}

long contar_mezcla(int n, enum entrada orden) {
  static int a[MAXIMO];
  preparar(a, n, orden);
  mezclar(a, n);
  return comparaciones;
}

int main(void) {
  printf("     n           por insercion               por mezcla\n");
  printf("        ordenada    al azar    al reves       al azar\n");
  for (int n = 1000; n <= MAXIMO; n *= 2) {
    long ordenada = contar_insercion(n, ORDENADA);
    long al_azar = contar_insercion(n, AL_AZAR);
    long al_reves = contar_insercion(n, AL_REVES);
    long mezcla = contar_mezcla(n, AL_AZAR);
    printf("%6d  %8ld  %9ld  %10ld  %12ld\n", n, ordenada, al_azar, al_reves, mezcla);
  }
  return 0;
}
