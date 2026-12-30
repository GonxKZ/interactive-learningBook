#include <print>

class Mapa {
public:
    using Fila = int[3];
    auto fila(int n) -> Fila*;

private:
    Fila casillas[2] = {{1, 2, 3}, {4, 5, 6}};
};

auto Mapa::fila(int n) -> Fila* { return &casillas[n]; }

int main() {
    Mapa mapa;
    std::println("{}", (*mapa.fila(1))[2]);
}
