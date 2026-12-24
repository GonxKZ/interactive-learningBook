#include <limits.h>
#include <stdio.h>

struct lote {
    int precio;
    int unidades;
};

int total(const struct lote *lotes, int cuantos) {
    int suma;
    suma = 0;
    for (int i = 0; i < cuantos; i++) {
        suma += lotes[i].precio * lotes[i].unidades;
    }
    return suma;
}

int cabe_uno_mas(int cuenta) {
    if (cuenta + 1 > cuenta) {
        return 1;
    }
    return 0;
}

int main(void) {
    struct lote compra[3] = {{250, 4}, {30, 12}, {999, 1}};
    int suma = total(compra, 3);
    printf("total: %d\n", suma);
    if (suma > 2000) {
        printf("con descuento: %d\n", suma - suma / 10);
    }
    int visitas = INT_MAX;
    printf("cabe otra visita: %d\n", cabe_uno_mas(visitas));
}
