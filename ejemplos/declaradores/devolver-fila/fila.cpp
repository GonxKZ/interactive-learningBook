#include <print>

int mapa[2][3]{{1, 2, 3}, {4, 5, 6}};

int (&fila(int cual))[3] { return mapa[cual]; }

int main() {
    fila(1)[0] = 40;
    for (int casilla : fila(1)) std::print("{} ", casilla);
    std::println("");
}
