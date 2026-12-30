#include <algorithm>
#include <array>
#include <cstdio>
#include <string>
#include <vector>

// region: laberinto
const std::vector<std::string> LABERINTO{
    "S   #       #   ",
    "### # ##### # # ",
    "    # #   #   # ",
    " #### # # ##### ",
    "      # #     # ",
    " ###### ##### # ",
    "        #      M"};
// endregion

int main() {
    const int alto = static_cast<int>(LABERINTO.size()), ancho = static_cast<int>(LABERINTO[0].size());
    const auto letra = [&](int casilla) { return LABERINTO[casilla / ancho][casilla % ancho]; };
    // region: recorrer
    std::vector<int> pasos(alto * ancho, -1), desde(alto * ancho, -1), cola{0};
    pasos[0] = 0;
    for (std::size_t sale = 0; sale < cola.size(); ++sale) {
        const int v = cola[sale], f = v / ancho, c = v % ancho;
        const std::array<std::array<int, 2>, 4> al_lado{{{f - 1, c}, {f, c - 1}, {f, c + 1}, {f + 1, c}}};
        for (const auto& [g, d] : al_lado) {
            if (g < 0 || g == alto || d < 0 || d == ancho) continue;
            const int w = g * ancho + d;
            if (letra(w) == '#' || pasos[w] != -1) continue;
            pasos[w] = pasos[v] + 1;
            desde[w] = v;
            cola.push_back(w);
        }
    }
    // endregion
    const int salida = *std::ranges::find(cola, 'M', letra);
    // region: volver
    std::vector<bool> camino(pasos.size());
    for (int v = salida; v != -1; v = desde[v]) camino[v] = true;
    // endregion
    for (int f = 0; f < alto; ++f) {
        for (int c = 0; c < ancho; ++c) {
            const int v = f * ancho + c;
            if (letra(v) == '#') std::printf(" ###");
            else std::printf("%3d%c", pasos[v], camino[v] ? '*' : ' ');
        }
        std::puts("");
    }
    std::printf("la salida está a %d pasos\n", pasos[salida]);
}
