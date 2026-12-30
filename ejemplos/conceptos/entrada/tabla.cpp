// Qué contesta cada pregunta con cada tipo, para la lámina «Un concepto a la
// entrada de una plantilla».
#include <concepts>
#include <print>
#include <string>
#include <utility>

struct Compra {
    int euros;
};

struct Medida {
    explicit Medida(int cuantos) : cm(cuantos) {}
    int cm;
};
Medida operator+(Medida a, Medida b) { return Medida(a.cm + b.cm); }

struct Bote {
    int litros;
};
Bote operator+(Bote& a, Bote& b) {
    return {std::exchange(a.litros, 0) + std::exchange(b.litros, 0)};
}

template <typename T>
concept ElMismo = requires(T a, T b) {
    { a + b } -> std::same_as<T>;
};
template <typename T>
concept Convertible = requires(T a, T b) {
    { a + b } -> std::convertible_to<T>;
};
template <typename T>
concept Fijos = requires(T const& a, T const& b) {
    { a + b } -> std::same_as<T>;
};
template <typename T>
concept Crear = requires(T a, T b) {
    { a + b } -> std::same_as<T>;
    T{};
};

template <typename T>
void fila(char const* nombre) {
    std::println("{:7}{:7}{:7}{:7}{:7}", nombre, ElMismo<T>, Convertible<T>, Fijos<T>, Crear<T>);
}

int main() {
    fila<int>("int");
    fila<std::string>("string");
    fila<short>("short");
    fila<int*>("int*");
    fila<Compra>("Compra");
    fila<Medida>("Medida");
    fila<Bote>("Bote");
}
