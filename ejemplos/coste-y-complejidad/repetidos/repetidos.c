// ¿Hay dos números iguales en la lista? Comparando todos con todos, y ordenando antes.
#include <stdio.h>

enum { MAXIMO = 32000 };

long comparaciones = 0;

// region: todos
int hay_iguales(const int a[], int n) {
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      comparaciones++;
      if (a[i] == a[j]) {
        return 1;
      }
    }
  }
  return 0;
}
// endregion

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

// region: vecinos
int hay_iguales_ordenando(int a[], int n) {
  mezclar(a, n);
  for (int i = 1; i < n; i++) {
    comparaciones++;
    if (a[i - 1] == a[i]) {
      return 1;
    }
  }
  return 0;
}
// endregion

int main(void) {
  static int a[MAXIMO];
  printf("     n   todos con todos   ordenando antes\n");
  for (int n = 1000; n <= MAXIMO; n *= 2) {
    // 7919 es primo y no divide a ninguno de estos n, así que los n números salen distintos.
    for (int i = 0; i < n; i++) {
      a[i] = (int)(i * 7919L % n);
    }
    comparaciones = 0;
    int uno = hay_iguales(a, n);
    long todos = comparaciones;
    comparaciones = 0;
    int otro = hay_iguales_ordenando(a, n);
    if (uno != 0 || otro != 0) {
      return 1;
    }
    printf("%6d  %16ld  %16ld\n", n, todos, comparaciones);
  }
  return 0;
}
