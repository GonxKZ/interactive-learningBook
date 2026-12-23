#include <stdio.h>
#include <string.h>
#include <time.h>

enum { LARGO = 32, VUELTAS = 2000, TANDAS = 200, RONDAS = 20 };

// region: deprisa
[[gnu::noinline]] static bool iguales_deprisa(const unsigned char *a, const unsigned char *b) {
    for (int i = 0; i < LARGO; i++)
        if (a[i] != b[i]) return false;     // en cuanto uno falla, ya lo sabe
    return true;
}
// endregion

// region: siempre
[[gnu::noinline]] static bool iguales_siempre(const unsigned char *a, const unsigned char *b) {
    unsigned char distintos = 0;
    for (int i = 0; i < LARGO; i++)
        distintos |= a[i] ^ b[i];           // los mira todos, pase lo que pase
    return distintos == 0;
}
// endregion

typedef bool comparacion(const unsigned char *, const unsigned char *);

static double pasan(struct timespec antes) {
    struct timespec ahora;
    clock_gettime(CLOCK_MONOTONIC, &ahora);
    return (ahora.tv_sec - antes.tv_sec) * 1e9 + (ahora.tv_nsec - antes.tv_nsec);
}

// Lo que dura un ciclo, en nanosegundos: cuatro mil sumas en cadena, a una por ciclo.
static double un_ciclo(void) {
    double mejor = 1e9;
    for (int t = 0; t < TANDAS * RONDAS; t++) {
        struct timespec antes;
        long x = 0;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        for (int i = 0; i < 1000; i++)
            asm volatile("add $1, %0\n\tadd $1, %0\n\tadd $1, %0\n\tadd $1, %0" : "+r"(x) : : "cc");
        double ns = pasan(antes) / 4000;
        if (ns < mejor) mejor = ns;
    }
    return mejor;
}

static double cronometrar(comparacion *f, const unsigned char *a, const unsigned char *b) {
    [[maybe_unused]] static volatile bool resultado;
    double mejor = 1e9;
    for (int t = 0; t < TANDAS; t++) {
        struct timespec antes;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        for (int i = 0; i < VUELTAS; i++) resultado = f(a, b);
        double ns = pasan(antes) / VUELTAS;
        if (ns < mejor) mejor = ns;
    }
    return mejor;
}

int main(void) {
    const unsigned char clave[LARGO + 1] = "el-perro-de-san-roque-no-tiene-r";
    comparacion *maneras[] = {iguales_deprisa, iguales_siempre};
    double menor[LARGO / 8][2];
    for (int fila = 0; fila < LARGO / 8; fila++) menor[fila][0] = menor[fila][1] = 1e9;
    // Muchas rondas por todos los casos, para que un mal rato de la máquina no caiga en uno solo.
    for (int ronda = 0; ronda < RONDAS; ronda++)
        for (int fila = 0; fila < LARGO / 8; fila++) {
            unsigned char intento[LARGO];
            memcpy(intento, clave, LARGO);
            intento[8 * fila] ^= 1;
            for (int cual = 0; cual < 2; cual++) {
                double ns = cronometrar(maneras[cual], clave, intento);
                if (ns < menor[fila][cual]) menor[fila][cual] = ns;
            }
        }
    double ciclo = un_ciclo();
    puts("ciclos por comparación");
    puts("letras acertadas   sale al primer fallo   las mira todas");
    for (int fila = 0; fila < LARGO / 8; fila++)
        printf("%16d %22.0f %16.0f\n", 8 * fila, menor[fila][0] / ciclo, menor[fila][1] / ciclo);
}
