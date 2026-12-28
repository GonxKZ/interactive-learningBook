// Cien millones de textos de cuatro bytes al azar.
#include <stdint.h>
#include <stdio.h>
#include <string.h>

int main(void) {
    uint64_t estado = 1;
    long llegan[5] = { 0 };
    for (int i = 0; i < 100'000'000; i++) {
        estado = estado * 6364136223846793005 + 1442695040888963407;
        uint32_t texto = (uint32_t)(estado >> 32);
        int iguales = 0;
        while (iguales < 4 && memcmp(&texto, "fn()", (size_t)iguales + 1) == 0) iguales++;
        for (int k = 1; k <= iguales; k++) llegan[k]++;
    }
    for (int k = 1; k <= 4; k++) printf("empiezan por %-4.*s %ld\n", k, "fn()", llegan[k]);
}
