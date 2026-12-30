// Las situaciones de la lámina «Un concepto a la entrada de una plantilla».
// Cada una cambia una cosa, el vector o una línea, y se elige con `-D`.
#include <concepts>
#include <print>
#include <string>
#include <utility>
#include <vector>

struct Compra {
    int euros;
};

// region: tipos
struct Medida {
    explicit Medida(int cuantos) : cm(cuantos) {}
    int cm;
};
Medida operator+(Medida a, Medida b) { return Medida(a.cm + b.cm); }

struct Bote {
    int litros;
};
// Al sumar dos botes se vacían los dos.
Bote operator+(Bote& a, Bote& b) {
    return {std::exchange(a.litros, 0) + std::exchange(b.litros, 0)};
}
// endregion

template <typename T>
#if defined NADA
concept Sumable = true;
#elif defined CONVERTIBLE
concept Sumable = requires(T a, T b) {
    { a + b } -> std::convertible_to<T>;
};
#elif defined FIJOS
concept Sumable = requires(T const& a, T const& b) {
    { a + b } -> std::same_as<T>;
};
#elif defined CREAR
concept Sumable = requires(T a, T b) {
    { a + b } -> std::same_as<T>;
    T{};
};
#else
concept Sumable = requires(T a, T b) {
    { a + b } -> std::same_as<T>;
};
#endif

#ifdef SIN_CONCEPTO
template <typename T>
#else
template <Sumable T>
#endif
T total(std::vector<T> const& v) {
    T suma{};
    for (T const& uno : v) suma = suma + uno;
    return suma;
}

#ifdef OTRA
template <typename T>
void total(std::vector<T> const& v) { std::println("{} cosas que no se suman", v.size()); }
#endif

int main() {
#if defined ENTEROS
    std::vector<int> precios{5, 20, 12};
    std::println("{}", total(precios));
#elif defined CORTOS
    std::vector<short> cortos{5, 20, 12};
    std::println("{}", total(cortos));
#elif defined TEXTOS
    std::vector<std::string> nombres{"Ana", "Luis"};
    std::println("{}", total(nombres));
#elif defined PUNTEROS
    int a = 5, b = 20;
    std::vector<int*> punteros{&a, &b};
    total(punteros);
#elif defined MEDIDAS
    std::vector medidas{Medida(170), Medida(15)};
    total(medidas);
#elif defined BOTES
    std::vector<Bote> botes{{3}, {4}};
    total(botes);
#else
    std::vector<Compra> compras{{5}, {20}};
    total(compras);
#endif
}
