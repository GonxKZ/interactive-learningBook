#include <stdint.h>

int64_t otra(int64_t x);

int64_t antes(int64_t a, int64_t b) { return a * b; }
int64_t despues(int64_t a, int64_t b) { return otra(a) + b; }
