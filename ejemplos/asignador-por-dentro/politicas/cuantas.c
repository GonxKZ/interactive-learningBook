#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

enum { CABEN = 16, MAYOR = 1040, SITIOS = 1 << 20 };

static uint64_t direcciones[SITIOS];
static size_t trozos[SITIOS];

// Dónde está apuntado lo que mide el bloque de una dirección.
static size_t *trozo_de(uint64_t direccion) {
    size_t h = (direccion * 0x9E3779B97F4A7C15u) >> 44;
    while (direcciones[h] != 0 && direcciones[h] != direccion) h = (h + 1) % SITIOS;
    direcciones[h] = direccion;
    return &trozos[h];
}

// region: main
int main(int argc, char **argv) {
    FILE *f = argc > 1 ? fopen(argv[1], "rb") : nullptr;
    if (f == nullptr) return 1;
    int guardados[MAYOR / 16 + 1] = {0};
    int todas = 0, pequenas = 0, de_la_cache = 0;
    uint64_t registro[2]; // la dirección y los bytes, o un 0 si se libera
    while (fread(registro, sizeof registro, 1, f) == 1) {
        size_t *trozo = trozo_de(registro[0]);
        if (registro[1] != 0) {
            *trozo = (registro[1] + 8 + 15) & ~(size_t)15;
            if (*trozo < 32) *trozo = 32;
            todas++;
            if (*trozo > MAYOR) continue;
            pequenas++;
            if (guardados[*trozo / 16] == 0) continue;
            guardados[*trozo / 16]--;
            de_la_cache++;
        } else if (*trozo != 0 && *trozo <= MAYOR && guardados[*trozo / 16] < CABEN) {
            guardados[*trozo / 16]++;
        }
    }
    printf("peticiones               %6d\n", todas);
    printf("de 1032 bytes o menos    %6d\n", pequenas);
    printf("servidas desde la caché  %6d\n", de_la_cache);
}
// endregion
