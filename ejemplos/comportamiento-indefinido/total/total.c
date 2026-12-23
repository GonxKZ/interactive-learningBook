#include <stdlib.h>

long total_c(const long *v, long n) {
    long s = 0;
    for (long i = 0; i < n; i++) s += v[i];
    return s;
}

long total_l(const long *v, long n) {
    long s = 0;
    for (long i = 0; i < n; i++) {
        if (__builtin_add_overflow(s, v[i], &s)) abort();
    }
    return s;
}
