#include <print>

struct Tablero {
    int casillas[9]{};
    int& operator[](int fila, int columna) { return casillas[fila * 3 + columna]; }
};

[[nodiscard]] int doble(int n) { return 2 * n; }

int main() {
    int notas[3]{5, 8, 10};
    std::println("{}", notas[1]);

    Tablero tablero;
    tablero[1, 2] = 7;
    std::println("{}", tablero.casillas[5]);

    auto sumar = [](int a, int b) { return a + b; };
    std::println("{}", sumar(notas[0], doble(10)));

    auto [primera, segunda, tercera] = notas;
    std::println("{} {} {}", primera, segunda, tercera);

    int* pedidos = new int[4]{};
    std::println("{}", pedidos[3]);
    delete[] pedidos;
}
