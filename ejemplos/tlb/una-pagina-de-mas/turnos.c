#include <stdio.h>
#include <stdlib.h>

enum { HUECOS = 72, VUELTAS = 1000 };

// region: simular
// Porcentaje de aciertos al dar VUELTAS vueltas a `paginas` páginas, siempre en el mismo orden.
static double aciertos(int paginas, int al_azar) {
    int pagina[HUECOS], usada[HUECOS];
    for (int h = 0; h < HUECOS; h++) pagina[h] = usada[h] = -1;

    int bien = 0, total = paginas * VUELTAS;
    for (int t = 0; t < total; t++) {
        int busco = t % paginas, donde = -1, vieja = 0;
        for (int h = 0; h < HUECOS; h++) {
            if (pagina[h] == busco) donde = h;
            if (usada[h] < usada[vieja]) vieja = h;
        }
        if (donde >= 0) bien++;
        else donde = al_azar ? rand() % HUECOS : vieja;
        pagina[donde] = busco;
        usada[donde] = t;
    }
    return 100.0 * bien / total;
}
// endregion

int main(void) {
    printf("páginas   la menos usada   al azar\n");
    int casos[] = {64, 72, 73, 80, 96, 144};
    for (int i = 0; i < 6; i++)
        printf("%7d %13.1f %% %8.1f %%\n", casos[i], aciertos(casos[i], 0), aciertos(casos[i], 1));
}
