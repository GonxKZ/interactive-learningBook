#include <stdio.h>
#include <string.h>
#include <time.h>

enum { LARGO = 32, VUELTAS = 2000, TANDAS = 2000 };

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

static double cronometrar(comparacion *f, const unsigned char *a, const unsigned char *b) {
    [[maybe_unused]] static volatile bool resultado;
    double mejor = 1e9;
    for (int t = 0; t < TANDAS; t++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        for (int i = 0; i < VUELTAS; i++) resultado = f(a, b);
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double ns = (despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec);
        if (ns / VUELTAS < mejor) mejor = ns / VUELTAS;
    }
    return mejor;
}

int main(void) {
    const unsigned char clave[LARGO + 1] = "el-perro-de-san-roque-no-tiene-r";
    puts("letras acertadas   sale al primer fallo   las mira todas");
    for (int buenas = 0; buenas <= LARGO; buenas += 8) {
        unsigned char intento[LARGO];
        memcpy(intento, clave, LARGO);
        if (buenas < LARGO) intento[buenas] ^= 1;
        printf("%16d %19.1f ns %13.1f ns\n", buenas, cronometrar(iguales_deprisa, clave, intento),
               cronometrar(iguales_siempre, clave, intento));
    }
}
