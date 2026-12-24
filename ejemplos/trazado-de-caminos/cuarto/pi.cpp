// Pi tirando puntos en un cuadrado, y cuánto falla según los que se tiran.
#include "basico.hpp"

// region: dentro
double estima_pi(int puntos, Azar& azar) {
    int dentro = 0;
    for (int i = 0; i < puntos; ++i) {
        const float x = azar();
        const float y = azar();
        if (x * x + y * y < 1) ++dentro;
    }
    return 4.0 * dentro / puntos;
}
// endregion

int main() {
    std::printf("  puntos   una vez     fallo típico   por la raíz\n");
    for (int puntos = 100; puntos <= 1'638'400; puntos *= 4) {
        Azar primera(2);
        const double una = estima_pi(puntos, primera);
        // El fallo típico, repitiendo la cuenta con otros puntos.
        const int veces = 400;
        std::vector<double> cuadrados(static_cast<std::size_t>(veces));
        por_filas(veces, [&](int v) {
            Azar azar(static_cast<std::uint64_t>(1000 + v));
            const double d = estima_pi(puntos, azar) - std::numbers::pi;
            cuadrados[static_cast<std::size_t>(v)] = d * d;
        });
        double suma = 0;
        for (double c : cuadrados) suma += c;
        const double fallo = std::sqrt(suma / veces);
        std::printf("%8d   %.5f      %.5f        %.2f\n", puntos, una, fallo,
                    fallo * std::sqrt(puntos));
    }
}
