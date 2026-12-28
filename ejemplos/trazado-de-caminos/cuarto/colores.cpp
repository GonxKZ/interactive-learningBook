// Las tres canicas con el cielo encima, y cuánto refleja un vidrio.
#include "materiales.hpp"

int main() {
    ensenar(pinta(256, 0.001F), 0.9F);

    std::printf("\nmirando un vidrio     se refleja\n");
    for (int grados : {0, 30, 45, 60, 75, 85, 90}) {
        const float coseno = std::cos(static_cast<float>(grados) * 0.0174532925F);
        std::printf("a %2d grados de frente   %5.1f %%\n", grados, 100 * schlick(coseno, 1.5F));
    }
}
