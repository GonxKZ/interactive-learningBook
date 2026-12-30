#include <stdio.h>

#if __STDC_VERSION__ > 202311L
#define CUANTOS(v) _Countof(v)
#else
#define CUANTOS(v) (sizeof(v) / sizeof((v)[0]))
#endif

int main(void) {
    int notas[7];
    printf("%zu\n", CUANTOS(notas));
}
