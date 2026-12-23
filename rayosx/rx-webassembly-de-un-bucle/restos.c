#include <stdint.h>

int64_t restos(int64_t n) {
    int64_t s = 0;
    for (int64_t i = 0; i < n; i++) s += i * i % 7;
    return s;
}
