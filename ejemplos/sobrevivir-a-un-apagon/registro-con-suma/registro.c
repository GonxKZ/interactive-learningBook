#include <stdint.h>
#include <stdio.h>
#include <string.h>

// region: suma
// FNV-1a: cada byte cambia el resultado entero.
static uint32_t suma(const uint8_t *bytes, uint32_t cuantos) {
    uint32_t s = 2166136261u;
    for (uint32_t i = 0; i < cuantos; i++) s = (s ^ bytes[i]) * 16777619u;
    return s;
}
// endregion

// region: anotar
static size_t anotar(uint8_t *registro, size_t usado, const char *texto) {
    uint32_t largo = strlen(texto);
    uint32_t comprobacion = suma((const uint8_t *)texto, largo);
    memcpy(registro + usado, &largo, 4);
    memcpy(registro + usado + 4, &comprobacion, 4);
    memcpy(registro + usado + 8, texto, largo);
    return usado + 8 + largo;
}
// endregion

// region: recuperar
// Cuántos apuntes seguidos, desde el principio, han llegado enteros.
static int recuperar(const uint8_t *registro, size_t hay) {
    int buenos = 0;
    size_t aqui = 0;
    while (hay - aqui >= 8) {
        uint32_t largo, comprobacion;
        memcpy(&largo, registro + aqui, 4);
        memcpy(&comprobacion, registro + aqui + 4, 4);
        if (largo == 0 || largo > hay - aqui - 8) break;
        if (suma(registro + aqui + 8, largo) != comprobacion) break;
        aqui += 8 + largo;
        buenos++;
    }
    return buenos;
}
// endregion

int main(void) {
    uint8_t registro[256];
    size_t usado = 0;
    usado = anotar(registro, usado, "entran 20");
    usado = anotar(registro, usado, "salen 5");
    usado = anotar(registro, usado, "entran 100");
    printf("el registro mide %zu bytes\n", usado);

    // Un corte en cada byte. Lo que no llegó falta, o está a ceros.
    int antes = -1;
    for (size_t corte = 0; corte <= usado; corte++) {
        uint8_t con_ceros[256] = {0};
        memcpy(con_ceros, registro, corte);
        int buenos = recuperar(registro, corte);
        if (recuperar(con_ceros, usado) != buenos) printf("los ceros cambian el corte %zu\n", corte);
        if (buenos != antes) printf("desde el corte en el byte %zu: %d\n", corte, buenos);
        antes = buenos;
    }

    int colados = 0;
    for (size_t bit = 0; bit < usado * 8; bit++) {
        registro[bit / 8] ^= 1 << bit % 8;
        if (recuperar(registro, usado) == 3) colados++;
        registro[bit / 8] ^= 1 << bit % 8;
    }
    printf("de %zu bits cambiados de uno en uno, se cuelan %d\n", usado * 8, colados);
}
