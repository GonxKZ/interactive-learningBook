#include <stddef.h>

int cabe(const char *libre, const char *fin, unsigned largo) {
    if (largo > (size_t)(fin - libre)) return 1;
    return 0;
}
