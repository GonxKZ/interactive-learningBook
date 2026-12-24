// Una esquina de la primera foto, antes y después de suavizarla.
#include <cstdio>
#include "en-serie.hpp"

int main() {
    Camara camara;
    Foto cruda = camara.foto(3), limpia, suave;
    for (int y = 0; y < ALTO; ++y) limpiar(cruda, camara.oscura, limpia, y);
    for (int y = 1; y < ALTO - 1; ++y) suavizar(limpia, suave, y);
    std::vector<Punto> estrellas = buscar(cruda, camara.oscura);

    constexpr int X = 133, Y = 15;
    const char tinta[] = " .:-=+*#%@";
    auto letra = [&](float luz) { return tinta[std::clamp(int(luz / 12), 0, 9)]; };
    for (int y = Y; y < Y + 16; ++y) {
        for (int x = X; x < X + 34; ++x) std::putchar(letra(limpia.en(x, y)));
        std::printf("  |  ");
        for (int x = X; x < X + 34; ++x)
            std::putchar(std::ranges::count(estrellas, Punto{x, y}) ? 'O' : letra(suave.en(x, y)));
        std::putchar('\n');
    }
}
