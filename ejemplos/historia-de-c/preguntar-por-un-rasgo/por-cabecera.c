#include <stdio.h>

#if __has_include(<stdcountof.h>)
#include <stdcountof.h>
#define CUANTOS(v) countof(v)
#define CON "countof"
#else
#define CUANTOS(v) (sizeof(v) / sizeof((v)[0]))
#define CON "una división"
#endif

int main(void) {
    int notas[7];
    printf("%zu, con %s\n", CUANTOS(notas), CON);
}
