// La misma `total`, corrigiendo lo que pide `Sumable`. La condición y el vector se eligen con `-D`.
#include <concepts>
#include <print>
#include <utility>
#include <vector>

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

// Al sumar dos jarras solo se vacía la de la izquierda.
struct Jarra {
    int litros;
};
Jarra operator+(Jarra& a, Jarra const& b) {
    return {std::exchange(a.litros, 0) + b.litros};
}

// A un bono ya impreso no se le cambia el valor.
struct Bono {
    int const euros = 0;
};
Bono operator+(Bono const& a, Bono const& b) { return {a.euros + b.euros}; }

#if defined CONVERTIBLE
template <typename T>
concept Sumable = requires(T a, T b) {
    { a + b } -> std::convertible_to<T>;
};
#elif defined COMO_EL_CUERPO
template <typename T>
concept Sumable = requires(T a, T const& b) {
    { a + b } -> std::same_as<T>;
};
#elif defined CREAR
template <typename T>
concept Sumable = requires(T a, T b) {
    { a + b } -> std::same_as<T>;
    T{};
};
#else  // Las tres correcciones a la vez.
template <typename T>
concept Sumable = requires(T a, T const& b) {
    { a + b } -> std::convertible_to<T>;
    T{};
};
#endif

template <Sumable T>
T total(std::vector<T> const& v) {
    T suma{};
    for (T const& uno : v) suma = suma + uno;
    return suma;
}

int main() {
#if defined CORTOS
    std::vector<short> cortos{5, 20, 12};
    std::println("{}", total(cortos));
#elif defined NO_CABE
    std::vector<short> cortos{30'000, 5'000};
    std::println("{}", total(cortos));
#elif defined MEDIDAS
    std::vector medidas{Medida(170), Medida(15)};
    total(medidas);
#elif defined BOTES
    std::vector<Bote> botes{{3}, {4}};
    total(botes);
#elif defined JARRAS
    std::vector<Jarra> jarras{{3}, {4}};
    std::println("{}", total(jarras).litros);
#else
    std::vector<Bono> bonos{{5}, {20}};
    total(bonos);
#endif
}
