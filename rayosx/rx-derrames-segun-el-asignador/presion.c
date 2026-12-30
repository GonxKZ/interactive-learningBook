#include <stdint.h>

void otra(void);

void presion(int64_t *v) {
    int64_t a = v[0] * 3, b = v[1] * 5, c = v[2] * 7, d = v[3] * 9;
    int64_t e = v[4] * 11, f = v[5] * 13, g = v[6] * 17, h = v[7] * 19;
    int64_t i = v[8] * 23, j = v[9] * 29, k = v[10] * 31, l = v[11] * 37;
    otra();
    v[0] = l, v[1] = k, v[2] = j, v[3] = i, v[4] = h, v[5] = g;
    v[6] = f, v[7] = e, v[8] = d, v[9] = c, v[10] = b, v[11] = a;
}
