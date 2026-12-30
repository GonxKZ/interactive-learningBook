#include "sonido.h"
#include <cstdio>

int main() {
    float a[2]{0.5F, 1.0F};
    const float b[2]{0.25F, 0.5F};
    mezclar(2, a, b);
    std::printf("%.2f %.2f %s\n", a[0], a[1],
                nombre_de_onda(ONDA_TRIANGULAR));
}
