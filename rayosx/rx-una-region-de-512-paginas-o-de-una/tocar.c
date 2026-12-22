#include <stddef.h>

void tocar(char *p) {
    for (size_t i = 0; i < 2097152; i += 4096)
        p[i] = 1;
}
