#include <vectorclass.h>

// region: suma
float suma(const float* v, int n) {
    Vec16f totales = 0;
    int i = 0;
    for (; i + 16 <= n; i += 16)
        totales += Vec16f().load(v + i);
    totales += Vec16f().load_partial(n - i, v + i);
    return horizontal_add(totales);
}
// endregion
