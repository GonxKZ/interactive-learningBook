#include "figura.h"
#include <stdio.h>

// region: informar
void informar(const struct figura *const *v, size_t n) {
    for (size_t i = 0; i < n; i++) {
        const struct figura *f = v[i];
        printf("%s: área %.2f, perímetro %.2f\n", f->ops->nombre, f->ops->area(f), f->ops->perimetro(f));
    }
}
// endregion
