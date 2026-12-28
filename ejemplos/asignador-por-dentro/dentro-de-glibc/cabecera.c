#include <stdlib.h>
#include <string.h>

// region: main
int main(void) {
    char *a = malloc(24), *b = malloc(100);
    strcpy(a, "hola");
    free(b);
}
// endregion
