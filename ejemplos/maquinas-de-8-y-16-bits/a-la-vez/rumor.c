#include <stdio.h>
#include <string.h>

enum { GENTE = 8 };

static void contar(const char *cuando, const int sabe[GENTE]) {
    printf("%-10s", cuando);
    for (int i = 0; i < GENTE; i++) printf(" %d", sabe[i]);
    putchar('\n');
}

int main(void) {
    int uno[GENTE] = {1}, actual[GENTE] = {1}, siguiente[GENTE];

    // region: paso
    // Cada cual se entera de lo que ya sabía el de su izquierda.
    for (int i = 1; i < GENTE; i++)
        if (uno[i - 1]) uno[i] = 1;
    contar("un array", uno);

    memcpy(siguiente, actual, sizeof actual);
    for (int i = 1; i < GENTE; i++)
        if (actual[i - 1]) siguiente[i] = 1;
    contar("dos arrays", siguiente);
    // endregion
}
