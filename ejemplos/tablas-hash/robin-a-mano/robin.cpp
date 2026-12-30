#include <array>
#include <cstdio>
#include <initializer_list>
#include <utility>

// region: distancia
constexpr int casillas = 10;

// La casilla de una clave es su cifra de las decenas. La 21 quiere la 2.
int suya(int clave) { return clave / 10; }

// Cuántas casillas hay de la suya a la i.
int distancia(int clave, int i) { return (i - suya(clave) + casillas) % casillas; }
// endregion

// region: poner
void poner(std::array<int, casillas>& tabla, int clave, bool robar) {
    int i = suya(clave);
    while (tabla[i] != 0) {
        if (robar && distancia(tabla[i], i) < distancia(clave, i))
            std::swap(tabla[i], clave);
        i = (i + 1) % casillas;
    }
    tabla[i] = clave;
}
// endregion

void escribir(const char* nombre, const std::array<int, casillas>& tabla) {
    std::printf("%-11s", nombre);
    int total = 0, peor = 0;
    for (int i = 0; i < casillas; ++i) {
        if (tabla[i] == 0) {
            std::printf("  ·");
            continue;
        }
        std::printf(" %d", tabla[i]);
        const int d = distancia(tabla[i], i);
        total += d;
        if (d > peor) peor = d;
    }
    std::printf("   suman %d, la peor %d\n", total, peor);
}

int main(int argc, char**) {
    if (argc == 1) {
        std::array<int, casillas> tabla{};
        for (int clave : {20, 30, 40, 21}) poner(tabla, clave, true);
        escribir("Robin Hood", tabla);
        return 0;
    }
    std::array<int, casillas> lineal{}, robin{};
    for (int clave : {31, 32, 41, 51, 33, 42, 61}) {
        poner(lineal, clave, false);
        poner(robin, clave, true);
    }
    escribir("lineal", lineal);
    escribir("Robin Hood", robin);
}
