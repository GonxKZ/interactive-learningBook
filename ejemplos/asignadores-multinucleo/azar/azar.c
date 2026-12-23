#include <stdint.h>
#include <stdio.h>
#include <string.h>

constexpr int VIVOS = 64;
constexpr int PRUEBAS = 100'000;
constexpr int MAXIMO = 8 * VIVOS;

static uint64_t semilla = 1;

static int al_azar(int limite) {
    semilla ^= semilla << 13;
    semilla ^= semilla >> 7;
    semilla ^= semilla << 17;
    return (int)(semilla % (uint64_t)limite);
}

int main(void) {
    printf("%d objetos vivos. Uno cualquiera se pasa de largo y pisa la casilla siguiente.\n", VIVOS);
    for (int veces = 1; veces <= 8; veces *= 2) {
        int casillas = VIVOS * veces, danos = 0;
        // region: prueba
        for (int prueba = 0; prueba < PRUEBAS; prueba++) {
            bool viva[MAXIMO + 1] = {};
            int donde[VIVOS];
            for (int i = 0; i < VIVOS; i++) {
                do donde[i] = al_azar(casillas); while (viva[donde[i]]);
                viva[donde[i]] = true;
            }
            danos += viva[donde[al_azar(VIVOS)] + 1];
        }
        // endregion
        printf("montón %d veces mayor: estropea a otro en el %4.1f %% de las pruebas\n", veces,
               100.0 * danos / PRUEBAS);
    }
}
