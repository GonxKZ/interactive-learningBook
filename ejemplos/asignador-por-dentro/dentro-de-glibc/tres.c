#include <stdlib.h>

// region: main
int main(void) {
    char *p[40];
    for (int i = 0; i < 40; i++) p[i] = malloc(24);
    for (int i = 0; i < 39; i++) free(p[i]);
    abort();
}
// endregion
