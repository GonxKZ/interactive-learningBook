#include <stdio.h>
#include <stdlib.h>

// Una etiqueta de 0 a 15 sacada al azar.
static int al_azar(void) { return rand() / (RAND_MAX / 16 + 1); }

// Una al azar que no sea la que hay ahora.
static int otra(int ahora) {
    int nueva = al_azar();
    while (nueva == ahora) nueva = al_azar();
    return nueva;
}

int main(void) {
    constexpr int intentos = 1'000'000;
    for (int distinta = 0; distinta < 2; distinta += 1) {
        long a_la_primera = 0, veces = 0;
        for (int i = 0; i < intentos; i += 1) {
            int del_puntero = al_azar(), memoria = del_puntero;
            for (int vez = 1;; vez += 1) { // la memoria se reutiliza
                memoria = distinta ? otra(memoria) : al_azar();
                if (memoria != del_puntero) continue;
                a_la_primera += vez == 1;
                veces += vez;
                break;
            }
        }
        printf("%s: a la primera, %.2f %%; de media, %.2f veces\n",
               distinta ? "distinta de la que había" : "cualquiera",
               100.0 * a_la_primera / intentos, (double)veces / intentos);
    }
}
