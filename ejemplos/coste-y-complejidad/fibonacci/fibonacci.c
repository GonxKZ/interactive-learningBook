// Fibonacci de dos maneras, contando los pasos de cada una.
#include <stdio.h>

// region: definicion
long llamadas = 0;

long fib(int n) {
  llamadas++;
  if (n < 2) {
    return n;
  }
  return fib(n - 1) + fib(n - 2);
}
// endregion

// region: tabla
long sumas = 0;

long fib_con_tabla(int n) {
  long f[100] = {0, 1};
  for (int i = 2; i <= n; i++) {
    f[i] = f[i - 1] + f[i - 2];
    sumas++;
  }
  return f[n];
}
// endregion

int main(void) {
  printf(" n        fib(n)    llamadas  sumas con la tabla\n");
  for (int n = 5; n <= 40; n += 5) {
    llamadas = 0;
    sumas = 0;
    long directo = fib(n);
    long tabla = fib_con_tabla(n);
    if (directo != tabla) {
      return 1;
    }
    printf("%2d  %12ld  %10ld  %18ld\n", n, directo, llamadas, sumas);
  }
  return 0;
}
