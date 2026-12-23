// Cuatro cálculos con más datos de los que caben en la caché. El argumento dice cuál.
#include <algorithm>
#include <array>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <vector>

// Son 4 millones de pasos en los tres últimos, y 20 en el primero.
constexpr int PASOS = 4'000'000;
#define SOLO [[gnu::noinline]]

struct Estrella {
    float x, y;
};
using Tabla = std::array<std::array<std::uint8_t, 256>, 16>;

// region: parejas
SOLO void parejas(const std::vector<Estrella>& catalogo,
                  const std::array<Estrella, 250>& mias,
                  std::array<int, 250>& cerca) {
    for (const Estrella& e : catalogo)
        for (int i = 0; i < 250; ++i) {
            float dx = mias[i].x - e.x, dy = mias[i].y - e.y;
            cerca[i] += dx * dx + dy * dy < 1;
        }
}
// endregion

// region: plantilla
SOLO void plantilla(const std::vector<float>& de,
                    std::vector<float>& en, int ancho, int alto) {
    for (int y = 1; y < alto - 1; ++y)
        for (int i = y * ancho + 1; i < (y + 1) * ancho - 1; ++i)
            en[i] = (de[i - ancho] + de[i - 1]
                   + de[i + 1] + de[i + ancho]) / 4;
}
// endregion

// region: enlaces
SOLO int enlaces(const std::vector<int>& sigue) {
    int donde = 0;
    for (int i = 0; i < PASOS; ++i) donde = sigue[donde];
    return donde;
}
// endregion

// region: automata
SOLO int automata(const Tabla& tabla,
                  const std::vector<std::uint8_t>& texto) {
    int estado = 0;
    for (std::uint8_t letra : texto)
        estado = tabla[estado][letra];
    return estado;
}
// endregion

int main(int, char** argumentos) {
    std::mt19937 azar{1};
    int sale = 0;
    switch (std::atoi(argumentos[1])) {
        case 0: {
            std::vector<Estrella> catalogo(80'000);
            std::array<Estrella, 250> mias{};
            std::array<int, 250> cerca{};
            for (Estrella& e : catalogo) e = {azar() % 100 * 1.0f, azar() % 100 * 1.0f};
            parejas(catalogo, mias, cerca);
            sale = cerca[0];
            break;
        }
        case 1: {
            std::vector<float> a(PASOS, 1), b(PASOS);
            plantilla(a, b, 2000, 2000);
            sale = b[2001] > 0;
            break;
        }
        case 2: {
            // Un enlace en cada línea de caché, y se recorren todas en un orden cualquiera.
            std::vector<int> orden(1 << 20), sigue(orden.size() * 16);
            std::iota(orden.begin(), orden.end(), 0);
            std::ranges::shuffle(orden, azar);
            for (std::size_t i = 0; i < orden.size(); ++i) sigue[orden[i] * 16] = orden[(i + 1) % orden.size()] * 16;
            sale = enlaces(sigue);
            break;
        }
        case 3: {
            Tabla tabla;
            for (auto& fila : tabla)
                for (std::uint8_t& e : fila) e = azar() % 16;
            std::vector<std::uint8_t> texto(PASOS);
            for (std::uint8_t& c : texto) c = azar();
            sale = automata(tabla, texto);
            break;
        }
    }
    return sale < 0;
}
