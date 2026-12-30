#include <stdio.h>

int f(void) { printf("f "); return 1; }
int g(void) { printf("g "); return 2; }
int h(void) { printf("h "); return 3; }
int resta(int a, int b) { return a - b; }

int main(void) {
  printf("vale %d\n", f() + g() * h());
  printf("vale %d\n", resta(f(), g()));
}
