#include <stdio.h>

enum { SIN_ACABAR = -1 };

// region: contraria
// Cuántos pasos da la contraria del decisor de `limite` antes de pararse.
// Si no le bastan los que `quedan`, SIN_ACABAR.
int contraria(int limite, int quedan) {
    if (quedan == 0) {
        return SIN_ACABAR;
    }
    quedan = quedan - 1; // el paso de preguntar

    // El decisor contesta ejecutándola, igual que nosotros, y se cansa al llegar a su límite.
    int paciencia = quedan < limite ? quedan : limite;
    int vistos = contraria(limite, paciencia);

    if (vistos != SIN_ACABAR) {
        return SIN_ACABAR; // «se para»: entonces da vueltas para siempre
    }
    if (quedan <= limite) {
        return SIN_ACABAR; // se nos han acabado los pasos esperando la respuesta
    }
    return 1 + limite + 1; // «no se para»: entonces se para
}
// endregion

int main(void) {
    int limites[] = {10, 100, 1000, 10000};

    for (int i = 0; i < 4; i++) {
        int limite = limites[i];
        int lo_que_ve = contraria(limite, limite);
        int de_verdad = contraria(limite, 100000);
        printf("límite %5d: el decisor dice que %s y se para en %d pasos\n", limite,
               lo_que_ve == SIN_ACABAR ? "no se para" : "se para", de_verdad);
    }

    printf("\nla contraria de  ");
    for (int c = 0; c < 4; c++) {
        printf("%9d", limites[c]);
    }
    for (int d = 0; d < 4; d++) {
        printf("\ndecisor de %5d ", limites[d]);
        for (int c = 0; c < 4; c++) {
            printf("%9s", contraria(limites[c], limites[d]) == SIN_ACABAR ? "falla" : "acierta");
        }
    }
    printf("\n");
    return 0;
}
