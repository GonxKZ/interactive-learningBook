#include "figura.h"

// region: main
int main(void) {
    struct circulo c = circulo(1.0);
    struct rectangulo r = rectangulo(2.0, 3.0);
    const struct figura *todas[] = {&c.base, &r.base};
    informar(todas, 2);
}
// endregion
