#include <stdio.h>

// region: abrigo
int abrigo(int grados) {
    int capas;
    if (grados < 15) {
        capas = 2;
    }
    if (grados < 20) {
        return capas;
    }
    return 0;
}
// endregion

int main(void) {
    printf("abrigo(17) = %d\n", abrigo(17));
    return 0;
}
