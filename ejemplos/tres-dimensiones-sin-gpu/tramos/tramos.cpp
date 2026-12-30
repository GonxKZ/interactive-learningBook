#include <algorithm>
#include <array>
#include <iostream>
#include <set>
#include <string>
#include <vector>

constexpr int ANCHO = 64;

// Lo que ocupa un polígono en esta línea: de x0 a x1, sin contar x1.
// `turno` es cuándo le toca en el árbol; el 0 es el más cercano.
struct Trozo {
    char letra;
    int turno, x0, x1;
    double cerca0, cerca1;  // 1/z al empezar y al acabar
};

const std::vector<Trozo> linea{
    {'a', 0, 8, 16, 0.50, 0.50},  {'b', 1, 38, 60, 0.25, 0.40},
    {'c', 2, 0, 30, 0.33, 0.20},  {'d', 3, 26, 48, 0.20, 0.10},
    {'e', 4, 10, 40, 0.10, 0.10}, {'f', 5, 0, 64, 0.05, 0.05}};

struct Tramo { const Trozo *de; int x0, x1; };

// region: barrer
// Va de izquierda a derecha por los bordes, y en cada uno mira quién es
// ahora el más cercano de los que están abiertos.
std::vector<Tramo> barrer(const std::vector<Trozo> &trozos) {
    struct Borde { int x; const Trozo *de; bool empieza; };
    std::vector<Borde> bordes;
    for (const Trozo &t : trozos) {
        bordes.push_back({t.x0, &t, true});
        bordes.push_back({t.x1, &t, false});
    }
    std::ranges::sort(bordes, {}, &Borde::x);

    auto antes = [](const Trozo *a, const Trozo *b) {
        return a->turno < b->turno;
    };
    std::set<const Trozo *, decltype(antes)> abiertos;
    std::vector<Tramo> salen;
    int desde = 0;
    for (const auto &[x, de, empieza] : bordes) {
        if (x > desde && !abiertos.empty())
            salen.push_back({*abiertos.begin(), desde, x});
        desde = x;
        if (empieza) abiertos.insert(de); else abiertos.erase(de);
    }
    return salen;
}
// endregion

int main() {
    int todos = 0, escritos = 0;
    for (const Trozo &t : linea) {
        std::cout << std::string(t.x0, ' ')
                  << std::string(t.x1 - t.x0, t.letra) << '\n';
        todos += t.x1 - t.x0;
    }

    std::string pantalla(ANCHO, ' ');
    std::array<double, ANCHO> cerca{};
    // region: rellenar
    for (const auto &[de, x0, x1] : barrer(linea))
        for (int x = x0; x < x1; x++) {
            double t = double(x - de->x0) / (de->x1 - de->x0);
            pantalla[x] = de->letra;
            cerca[x] = de->cerca0 + t * (de->cerca1 - de->cerca0);
            escritos++;
        }
    // endregion
    std::cout << std::string(ANCHO, '-') << '\n' << pantalla << '\n';

    // region: monstruo
    int comparados = 0;
    for (int x = 4; x < 46; x++) {
        comparados++;
        if (0.22 > cerca[x]) { pantalla[x] = 'M'; cerca[x] = 0.22; }
    }
    // endregion
    std::cout << pantalla << '\n';
    std::cout << "de lejos a cerca, " << todos
              << " escrituras; por tramos, "
              << escritos << "; con el monstruo, " << comparados
              << " comparaciones\n";
}
