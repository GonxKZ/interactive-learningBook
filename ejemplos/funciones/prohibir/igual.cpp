#include <print>

struct Casilla {
    int fila = 0;
    int columna = 0;
    bool operator==(const Casilla&) const = default;
};

int main() {
    Casilla torre{1, 2}, peon{1, 3};
    std::println("{}", torre == peon);
}
