#include <stdlib.h>

// region: main
int main(void) {
    char *p = malloc(24);
    free(p);
    free(p);
}
// endregion
