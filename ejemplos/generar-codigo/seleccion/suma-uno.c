#include <stdint.h>

void de_otro(int64_t *a, const int64_t *b, int64_t i) { a[i] = b[i] + 1; }
void del_mismo(int64_t *a, int64_t i) { a[i] = a[i] + 1; }
int64_t por_45(int64_t a) { return a * 45; }
