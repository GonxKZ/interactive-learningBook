// Una tabla con la que cualquier rectángulo se suma en cuatro lecturas.
#include <cstdio>

constexpr int N = 5;

int main() {
    int luz[N][N] = {{2, 1, 0, 3, 1}, {0, 5, 9, 4, 0}, {1, 8, 7, 6, 2}, {3, 2, 4, 1, 1}, {0, 1, 2, 0, 5}};
    int tabla[N + 1][N + 1] = {};  // con una fila y una columna de ceros

    // region: tabla
    for (int y = 0; y < N; ++y)  // prefijos de cada fila
        for (int x = 0; x < N; ++x)
            tabla[y + 1][x + 1] = tabla[y + 1][x] + luz[y][x];
    for (int x = 1; x <= N; ++x)  // y de cada columna de lo que ha salido
        for (int y = 1; y < N; ++y) tabla[y + 1][x] += tabla[y][x];
    // endregion

    for (int y = 0; y < N; ++y) {
        for (int x = 0; x < N; ++x) std::printf("%3d", luz[y][x]);
        std::printf("     ");
        for (int x = 0; x <= N; ++x) std::printf("%4d", tabla[y + 1][x]);
        std::printf("\n");
    }
    // region: rectangulo
    // Desde (x0, y0), sin llegar a x1 ni a y1.
    auto suma = [&](int x0, int y0, int x1, int y1) {
        return tabla[y1][x1] - tabla[y0][x1]
             - tabla[y1][x0] + tabla[y0][x0];
    };
    // endregion
    std::printf("\nlos nueve del centro: %d - %d - %d + %d = %d\n", tabla[4][4], tabla[1][4], tabla[4][1], tabla[1][1],
                suma(1, 1, 4, 4));
}
