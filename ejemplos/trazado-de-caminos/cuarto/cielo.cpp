// La luz que llega al suelo desde el cielo, según hacia dónde se mire más.
#include "basico.hpp"

constexpr double pi = std::numbers::pi;

struct Mirada {
    float coseno;  // con la vertical: 1 es mirar hacia arriba
    double densidad;
};

// region: densidades
// Todas las direcciones por igual.
Mirada uniforme(Azar& azar) { return {azar(), 1 / (2 * pi)}; }

// Más hacia arriba, en proporción al coseno.
Mirada por_coseno(Azar& azar) {
    const float c = std::sqrt(1 - azar());
    return {c, c / pi};
}

// Demasiado hacia arriba, con la quinta potencia del coseno.
Mirada muy_arriba(Azar& azar) {
    const float c = std::pow(1 - azar(), 1.0F / 6);
    return {c, 6 * std::pow(static_cast<double>(c), 5) / (2 * pi)};
}
// endregion

double cielo_nublado(float) { return 1; }
double cielo_claro(float c) { return 1 + 2 * static_cast<double>(c); }

template <typename Elegir, typename Cielo>
double una_vez(Elegir elegir, Cielo cielo, int muestras, Azar& azar) {
    double suma = 0;
    // region: promedio
    for (int m = 0; m < muestras; ++m) {
        const Mirada mira = elegir(azar);
        const double llega = cielo(mira.coseno) * mira.coseno;
        if (mira.densidad > 0) suma += llega / mira.densidad;
    }
    const double luz = suma / muestras;
    // endregion
    return luz;
}

template <typename Elegir, typename Cielo>
void prueba(const char* nombre, Elegir elegir, Cielo cielo, double exacto) {
    const int veces = 4000;
    Azar azar(3);
    std::printf("%-20s", nombre);
    double total = 0, peor = 0;
    for (int muestras : {64, 1024}) {
        double cuadrados = 0;
        for (int v = 0; v < veces; ++v) {
            const double luz = una_vez(elegir, cielo, muestras, azar);
            cuadrados += (luz - exacto) * (luz - exacto);
            if (muestras == 1024) {
                total += luz / veces;
                peor = std::max(peor, std::abs(luz - exacto));
            }
        }
        std::printf("    %6.2f %%", 100 * std::sqrt(cuadrados / veces) / exacto);
    }
    std::printf("    %6.1f %%    %.3f\n", 100 * peor / exacto, total);
}

int main() {
    std::printf("lo que falla la luz del suelo, en 4000 veces\n");
    std::printf("\ncielo igual por todas partes, %.3f\n", pi);
    std::printf("                     64 miradas  1024 miradas    la peor    media\n");
    prueba("todas igual", uniforme, cielo_nublado, pi);
    prueba("como el coseno", por_coseno, cielo_nublado, pi);
    prueba("muy hacia arriba", muy_arriba, cielo_nublado, pi);
    const double claro = 2 * pi * (0.5 + 2.0 / 3);
    std::printf("\ncielo tres veces más claro arriba, %.3f\n", claro);
    std::printf("                     64 miradas  1024 miradas    la peor    media\n");
    prueba("todas igual", uniforme, cielo_claro, claro);
    prueba("como el coseno", por_coseno, cielo_claro, claro);
    prueba("muy hacia arriba", muy_arriba, cielo_claro, claro);
}
