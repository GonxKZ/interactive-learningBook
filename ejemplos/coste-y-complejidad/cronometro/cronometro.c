// Lo que tarda la definición de Fibonacci, con el tiempo de procesador que da clock().
#include <stdio.h>
#include <time.h>

long fib(int n) {
  if (n < 2) {
    return n;
  }
  return fib(n - 1) + fib(n - 2);
}

int main(void) {
  for (int n = 36; n <= 44; n += 2) {
    clock_t antes = clock();
    long resultado = fib(n);
    double segundos = (double)(clock() - antes) / CLOCKS_PER_SEC;
    printf("fib(%d) = %ld en %.2f s\n", n, resultado, segundos);
  }
  return 0;
}
