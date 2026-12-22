#include <stdio.h>
#include <string.h>

enum { PAGINAS = 36864, MARCOS = PAGINAS - 5720, NADIE = -1 };

// Los marcos forman una fila: por delante sale la página y por detrás entra.
static int delante[PAGINAS], detras[PAGINAS], dentro[PAGINAS];
static int primera = NADIE, ultima = NADIE, cuantas = 0;

static void sacar(int p) {
    if (delante[p] != NADIE) detras[delante[p]] = detras[p];
    else primera = detras[p];
    if (detras[p] != NADIE) delante[detras[p]] = delante[p];
    else ultima = delante[p];
    dentro[p] = 0;
    cuantas--;
}

static void poner_al_final(int p) {
    delante[p] = ultima;
    detras[p] = NADIE;
    if (ultima != NADIE) detras[ultima] = p;
    else primera = p;
    ultima = p;
    dentro[p] = 1;
    cuantas++;
}

static void simular(int lru) {
    memset(dentro, 0, sizeof dentro);
    primera = ultima = NADIE;
    cuantas = 0;
    printf(lru ? "LRU: " : "FIFO:");
    for (int vuelta = 1; vuelta <= 4; vuelta++) {
        int fallos = 0;
        for (int i = 0; i < PAGINAS; i++) {
            int p = vuelta % 2 == 0 ? PAGINAS - 1 - i : i;
            // region: decidir
            if (dentro[p]) {
                if (lru) { // usarla la manda al final de la fila
                    sacar(p);
                    poner_al_final(p);
                }
            } else {
                fallos++;
                if (cuantas == MARCOS) sacar(primera);
                poner_al_final(p);
            }
            // endregion
        }
        printf(" %5d", fallos);
    }
    printf(" fallos\n");
}

int main(void) {
    simular(1);
    simular(0);
}
