#include <stdint.h>
#include <stdio.h>

enum { VIAS = 8, VUELTAS = 100'000 };

/* Un solo conjunto de ocho vías. Guarda qué línea hay en cada una y cuándo se usó por última vez. */
static int linea[VIAS], usada[VIAS], reloj;
static uint32_t arbol;    /* un bit por cruce de caminos: 0 si lo más viejo está a la izquierda */
static uint32_t azar = 2026;

// region: elegir
static int la_menos_reciente(void) {
    int via = 0;
    for (int otra = 1; otra < VIAS; otra++)
        if (usada[otra] < usada[via]) via = otra;
    return via;
}

static int la_mas_reciente(void) {
    int via = 0;
    for (int otra = 1; otra < VIAS; otra++)
        if (usada[otra] > usada[via]) via = otra;
    return via;
}

static int la_que_dice_el_arbol(void) {
    int cruce = 1;
    while (cruce < VIAS) cruce = 2 * cruce + (arbol >> cruce & 1);
    return cruce - VIAS;
}

static int una_al_azar(void) {
    azar ^= azar << 13; azar ^= azar >> 17; azar ^= azar << 5;
    return azar % VIAS;
}
// endregion

/* Los tres cruces por los que se llega a la vía pasan a señalar hacia el otro lado. */
static void apuntar(int via) {
    usada[via] = ++reloj;
    for (int cruce = via + VIAS; cruce > 1; cruce /= 2) {
        if (cruce % 2 == 0) arbol |= 1u << cruce / 2;
        else arbol &= ~(1u << cruce / 2);
    }
}

static double aciertos(int vecinos, int (*elegir)(void)) {
    for (int via = 0; via < VIAS; via++) linea[via] = -1, usada[via] = 0;
    arbol = 0;
    long cuantos = 0;
    for (long acceso = 0; acceso < (long)VUELTAS * vecinos; acceso++) {
        int buscada = acceso % vecinos, via = 0;
        while (via < VIAS && linea[via] != buscada) via++;
        if (via < VIAS) cuantos++;
        else {
            for (via = 0; via < VIAS && linea[via] != -1;) via++;    /* primero, un sitio vacío */
            if (via == VIAS) via = elegir();
            linea[via] = buscada;
        }
        apuntar(via);
    }
    return 100.0 * cuantos / ((double)VUELTAS * vecinos);
}

int main(void) {
    puts("vecinos    LRU  árbol   azar  la más reciente   (% de aciertos)");
    for (int vecinos = 8; vecinos <= 16; vecinos++)
        printf("%7d %6.1f %6.1f %6.1f %16.1f\n", vecinos, aciertos(vecinos, la_menos_reciente),
               aciertos(vecinos, la_que_dice_el_arbol), aciertos(vecinos, una_al_azar),
               aciertos(vecinos, la_mas_reciente));
}
