#include <stdio.h>

// region: original
// El programa del 27, con sus printf quitados.
void original(void) {
    int n = 27;
    while (n != 1) {
        if (n % 2 == 0) {
            n = n / 2;
        } else {
            n = 3 * n + 1;
        }
    }
}
// endregion

// region: anuncio
int main(void) {
    original();
    printf("se ha parado\n");
    return 0;
}
// endregion
