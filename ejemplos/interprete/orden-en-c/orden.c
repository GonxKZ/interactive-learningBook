#include <stdio.h>

int uno(void) { printf("uno "); return 1; }
int dos(void) { printf("dos "); return 2; }
int tres(void) { printf("tres "); return 3; }

int suma(int a, int b, int c) { return a + b + c; }

int main(void) {
    printf("= %d\n", uno() + dos() * tres());
    printf("= %d\n", suma(uno(), dos(), tres()));
}
