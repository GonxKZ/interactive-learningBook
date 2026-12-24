// De qué rebote sale la luz, y qué cuesta parar antes de tiempo.
#include "caminos.hpp"
#include "guardar.hpp"

int main() {
    const Cuarto cuarto = cuarto_con_lampara(1);
    const Imagen buena = lee("buena.luz");
    const int muestras = 2048;
    Cuenta todo;
    pinta(cuarto, muestras, {}, todo, 5);
    double suma = 0;
    for (std::size_t i = 1; i < todo.por_rebote.size(); ++i) suma += todo.por_rebote[i];
    std::printf("rebotes   luz de ese   hasta ahí\n");
    double hasta = 0;
    for (std::size_t i = 1; i <= 64; ++i) {
        hasta += todo.por_rebote[i];
        if (i <= 6 || i == 8 || i == 16 || i == 32)
            std::printf("%5zu      %5.1f %%     %5.1f %%\n", i, 100 * todo.por_rebote[i] / suma, 100 * hasta / suma);
    }

    struct Caso { const char* nombre; Reglas reglas; };
    std::printf("\n                     rayos por camino   fallo con 16   256   4096 caminos\n");
    for (const Caso& caso : {Caso{"hasta 64 rebotes", {}}, Caso{"hasta 4 rebotes", {.rebotes = 4}},
                             Caso{"ruleta rusa", {.ruleta = true}}}) {
        std::printf("%-20s", caso.nombre);
        for (int n : {16, 256, 4096}) {
            // Tantas imágenes como para lanzar siempre los mismos caminos.
            const int veces = 4096 / n;
            Cuenta c;
            double suma_de_fallos = 0;
            for (int v = 0; v < veces; ++v) {
                const Imagen i = pinta(cuarto, n, caso.reglas, c, static_cast<std::uint64_t>(100 + v));
                const double f = error_medio(i, buena);
                suma_de_fallos += f * f;
            }
            if (n == 16) std::printf("     %5.2f       ", static_cast<double>(c.rayos) / (72.0 * 24 * 4096));
            std::printf("   %6.1f %%", std::sqrt(suma_de_fallos / veces));
        }
        std::putchar('\n');
    }
}
