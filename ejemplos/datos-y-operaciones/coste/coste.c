#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { N = 65536, VUELTAS = 300 };

// region: funciones
[[gnu::noinline]] static int suma3(int x) { return x + 3; }
[[gnu::noinline]] static int suma5(int x) { return x + 5; }

static int (*const TABLA[2])(int) = {suma3, suma5};
static unsigned char orden[N];
// endregion

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e9 + (double)t.tv_nsec;
}

// region: bucles
[[gnu::noinline]] static int directa(void) {
    int x = 0;
    for (int i = 0; i < N; i++) x = suma3(x + orden[i]);
    return x;
}

[[gnu::noinline]] static int por_tabla(void) {
    int x = 0;
    for (int i = 0; i < N; i++) x = TABLA[orden[i]](x);
    return x;
}

[[gnu::noinline]] static int por_tabla_con_if(void) {
    int x = 0;
    for (int i = 0; i < N; i++) {
        if (orden[i] == 1) __asm__ volatile("nop");
        x = TABLA[orden[i]](x);
    }
    return x;
}
// endregion

static void medir(const char *que, int (*bucle)(void)) {
    double mejor = 1e18;
    for (int repeticion = 0; repeticion < 15; repeticion++) {
        double inicio = ahora();
        for (int k = 0; k < VUELTAS; k++) bucle();
        double tarda = ahora() - inicio;
        if (tarda < mejor) mejor = tarda;
    }
    printf("%s %5.2f ns\n", que, mejor / ((double)N * VUELTAS));
}

// region: ordenes
int main(void) {
    medir("directa                       ", directa);
    medir("tabla, siempre la misma       ", por_tabla);
    for (int i = 0; i < N; i++) orden[i] = (unsigned char)(i % 2);
    medir("tabla, una y una              ", por_tabla);
    medir("tabla, una y una, con un if   ", por_tabla_con_if);
    for (int i = 0; i < N; i++) orden[i] = (unsigned char)(rand() / 1024 % 2);
    medir("tabla, al azar                ", por_tabla);
}
// endregion
