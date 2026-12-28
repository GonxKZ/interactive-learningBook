// Los mismos caminos por punto, cada vez cuatro veces más.
#include "caminos.hpp"
#include "guardar.hpp"

int main() {
    const Cuarto cuarto = cuarto_con_lampara(1);
    const Imagen buena = lee("buena.luz");
    Cuenta nada;
    std::printf("caminos por punto     fallo   por la raíz\n");
    for (int n = 1; n <= 4096; n *= 4) {
        // La media de unas cuantas imágenes, para que no dependa de una racha.
        const int veces = std::max(1, 64 / n);
        double suma = 0;
        for (int v = 0; v < veces; ++v) {
            const double f = error_medio(pinta(cuarto, n, {.ruleta = true}, nada, static_cast<std::uint64_t>(10 + v)), buena);
            suma += f * f;
        }
        const double fallo = std::sqrt(suma / veces);
        std::printf("%10d          %6.1f %%      %4.0f\n", n, fallo, fallo * std::sqrt(n));
    }
}
