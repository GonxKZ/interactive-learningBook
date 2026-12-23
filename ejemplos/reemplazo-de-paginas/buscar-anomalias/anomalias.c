#include <stdio.h>

enum { LARGO = 12 };

static int lista[LARGO];
static long cuantas, peores;

// Fallos de FIFO con las n primeras peticiones de la lista.
static int fallos(int n, int marcos) {
    int cola[LARGO], ocupados = 0, primera = 0, total = 0;
    for (int i = 0; i < n; i++) {
        int esta = 0;
        for (int k = 0; k < ocupados; k++) esta |= cola[k] == lista[i];
        if (esta) continue;
        total++;
        if (ocupados < marcos) {
            cola[ocupados++] = lista[i];
        } else {
            cola[primera] = lista[i]; // la más antigua deja su sitio
            primera = (primera + 1) % marcos;
        }
    }
    return total;
}

// Dice si la lista falla más al pasar de 1 marco a 2, de 2 a 3 o de 3 a 4.
static void mirar(int n) {
    cuantas++;
    for (int marcos = 1; marcos <= 3; marcos++) {
        int menos = fallos(n, marcos), mas = fallos(n, marcos + 1);
        if (mas <= menos) continue;
        peores++;
        for (int i = 0; i < n; i++) printf("%d ", lista[i]);
        printf("  con %d marcos, %d fallos; con %d, %d\n", marcos, menos,
               marcos + 1, mas);
    }
}

// region: alargar
// Mira la lista y la alarga con cada página que ya ha salido y con una nueva.
static void alargar(int n, int distintas) {
    if (n > 0) mirar(n);
    if (n == LARGO) return;
    for (int pagina = 1; pagina <= distintas + 1; pagina++) {
        lista[n] = pagina;
        alargar(n + 1, pagina > distintas ? pagina : distintas);
    }
}
// endregion

int main(void) {
    alargar(0, 0);
    printf("%ld listas, y en %ld un marco más empeora\n", cuantas, peores);
}
