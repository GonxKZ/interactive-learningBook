#include <functional>
#include <print>
#include <vector>

using Busqueda = int const* (*)(double);

int mitad(double n) { return static_cast<int>(n / 2); }

int main() {
    std::println("{} {}", sizeof(int* [3]), alignof(double));
    std::println("{}", (int)3.9 + static_cast<int>(3.9));

    std::vector<int (*)(double)> pasos{mitad, mitad};
    std::function<int(double)> otra = pasos[0];
    std::println("{}", otra(9.0));

    int (*fila)[3] = new int[2][3]{{1, 2, 3}, {4, 5, 6}};
    std::println("{} {}", fila[1][2], sizeof(Busqueda));
    delete[] fila;
}
