#include <stdint.h>

int *ida_y_vuelta(int *p) {
    uintptr_t n = (uintptr_t)p;
    return (int *)n;
}
