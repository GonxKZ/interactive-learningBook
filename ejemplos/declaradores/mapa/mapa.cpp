#include <print>

void pintar(int (*filas)[3], int cuantas) {
    for (int i = 0; i < cuantas; ++i)
        std::println("{} {} {}", filas[i][0], filas[i][1], filas[i][2]);
}

int main() {
    int mapa[2][3]{{1, 2, 3}, {4, 5, 6}};
    std::println("{} {} {}", sizeof mapa, sizeof mapa[0], sizeof mapa[0][0]);
    pintar(mapa, 2);
}
