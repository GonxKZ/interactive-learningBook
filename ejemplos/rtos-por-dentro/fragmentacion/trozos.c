#include <stdio.h>
#include <string.h>

// region: monton
enum { BLOQUES = 16 };                      // de 64 bytes: 1 KiB en total
static char mapa[BLOQUES + 1] = "................";

static bool pedir(char duena, size_t bloques) {
    char hueco[BLOQUES + 1] = "";
    memset(hueco, '.', bloques);
    char *sitio = strstr(mapa, hueco);      // el primer hueco en el que cabe
    if (sitio != nullptr) memset(sitio, duena, bloques);
    printf("%s  %c pide %zu%s\n", mapa, duena, bloques, sitio != nullptr ? "" : ": no hay sitio");
    return sitio != nullptr;
}

static void liberar(char duena) {
    for (char *b = mapa; *b != '\0'; b++) {
        if (*b == duena) *b = '.';
    }
    printf("%s  se libera lo de %c\n", mapa, duena);
}
// endregion

// region: main
int main(void) {
    pedir('a', 5);
    pedir('b', 1);
    pedir('c', 5);
    pedir('d', 1);
    liberar('a');
    liberar('c');
    pedir('e', 8);
}
// endregion
