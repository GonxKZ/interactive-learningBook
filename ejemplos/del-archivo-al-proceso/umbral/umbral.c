#include <stdlib.h>
#include "donde.h"

int main(void) {
    for (int vuelta = 1; vuelta <= 3; vuelta++) {
        char *trozo = malloc(1024 * 1024);
        trozo[0] = 'x';
        printf("vuelta %d\n", vuelta);
        donde("1 MiB", trozo);
        free(trozo);
    }
}
