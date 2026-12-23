#include <array>
#include <iostream>

// Una pared de 64 × 32 téxeles con una medida de luz cada 16.
constexpr int ANCHO = 64, ALTO = 32, REJILLA = 16;
constexpr int COLUMNAS = ANCHO / REJILLA + 1, FILAS = ALTO / REJILLA + 1;
constexpr double luz[FILAS][COLUMNAS] = {
    {0.1, 0.2, 0.6, 0.3, 0.1},
    {0.2, 0.5, 1.0, 0.5, 0.2},
    {0.1, 0.2, 0.5, 0.0, 0.0}};

// region: ladrillo
// La textura: ladrillos de 16 × 8 con la junta oscura.
double ladrillo(int s, int t) {
    int corrido = t / 8 % 2 == 0 ? s : s + 8;
    return t % 8 == 7 || corrido % 16 == 15 ? 0.25 : 1;
}
// endregion

// region: luz
// La luz de un téxel es la media de las cuatro medidas que lo rodean, y
// pesa más la que está más cerca.
double luz_en(int s, int t) {
    int c = s / REJILLA, f = t / REJILLA;
    double u = double(s % REJILLA) / REJILLA;
    double v = double(t % REJILLA) / REJILLA;
    double arriba = luz[f][c] * (1 - u) + luz[f][c + 1] * u;
    double abajo = luz[f + 1][c] * (1 - u) + luz[f + 1][c + 1] * u;
    return arriba * (1 - v) + abajo * v;
}
// endregion

int main() {
    const char tonos[] = " .:-=+*#%@";
    std::array<std::array<double, ANCHO>, ALTO> superficie;
    // region: construir
    for (int t = 0; t < ALTO; t++)
        for (int s = 0; s < ANCHO; s++)
            superficie[t][s] = ladrillo(s, t) * luz_en(s, t);
    // endregion
    for (int t = 0; t < ALTO; t += 2) {
        for (int s = 0; s < ANCHO; s++)
            std::cout << tonos[int(superficie[t][s] * 9.99)];
        std::cout << "|\n";
    }
    std::cout << COLUMNAS * FILAS << " medidas de luz para "
              << ANCHO * ALTO << " téxeles\n";
}
