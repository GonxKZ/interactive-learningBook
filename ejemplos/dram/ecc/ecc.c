#include <stdint.h>
#include <stdio.h>
#include <string.h>

enum { BITS = 72 };  // 64 de datos y 8 de código

// region: guardar
static int es_potencia_de_dos(int n) { return (n & (n - 1)) == 0; }

static void guardar(uint64_t dato, unsigned char bit[BITS]) {
    int unos = 0, suma = 0;
    memset(bit, 0, BITS);
    for (int sitio = 1; sitio < BITS; sitio++) {
        if (es_potencia_de_dos(sitio)) continue;  // 1, 2, 4, 8, 16, 32 y 64 son del código
        bit[sitio] = dato & 1;
        dato >>= 1;
        if (bit[sitio]) suma ^= sitio;
    }
    for (int k = 1; k < BITS; k *= 2) bit[k] = (suma & k) != 0;
    for (int sitio = 1; sitio < BITS; sitio++) unos += bit[sitio];
    bit[0] = unos % 2;  // así, el total de unos es siempre par
}
// endregion

// region: leer
enum veredicto { BIEN, CORREGIDO, AVISO };

static enum veredicto leer(unsigned char bit[BITS]) {
    int suma = 0, unos = 0;
    for (int sitio = 0; sitio < BITS; sitio++) {
        unos += bit[sitio];
        if (bit[sitio]) suma ^= sitio;
    }
    if (unos % 2 == 0) return suma == 0 ? BIEN : AVISO;
    if (suma >= BITS) return AVISO;
    bit[suma] ^= 1;  // la suma es el número del bit estropeado
    return CORREGIDO;
}
// endregion

static int cuenta[4][3];  // por número de bits cambiados: arreglado, avisado, mal sin avisar

static void probar(const unsigned char *bueno, int cuantos, int x, int y, int z) {
    unsigned char bit[BITS];
    memcpy(bit, bueno, BITS);
    bit[x] ^= 1;
    if (cuantos > 1) bit[y] ^= 1;
    if (cuantos > 2) bit[z] ^= 1;
    enum veredicto v = leer(bit);
    int igual = memcmp(bit, bueno, BITS) == 0;
    cuenta[cuantos][v == AVISO ? 1 : igual ? 0 : 2]++;
}

int main(void) {
    unsigned char bit[BITS];
    guardar(0x0123456789ABCDEF, bit);
    for (int x = 0; x < BITS; x++) {
        probar(bit, 1, x, 0, 0);
        for (int y = 0; y < x; y++) {
            probar(bit, 2, x, y, 0);
            for (int z = 0; z < y; z++) probar(bit, 3, x, y, z);
        }
    }
    printf("bits cambiados  arreglado  avisado  mal sin avisar\n");
    for (int n = 1; n <= 3; n++) printf("%14d %10d %8d %15d\n", n, cuenta[n][0], cuenta[n][1], cuenta[n][2]);
}
