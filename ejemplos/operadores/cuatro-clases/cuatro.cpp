#include <cmath>
#include <compare>
#include <iostream>
#include <string>
#include <type_traits>
#include <utility>

struct Apodo {
    int n;
    std::weak_ordering operator<=>(const Apodo& o) const { return n <=> o.n; }
    bool operator==(const Apodo& o) const { return n == o.n; }
};

// region: clases
struct Fecha {
    int anyo, mes, dia;
    auto operator<=>(const Fecha&) const = default;
};

struct Cita {
    Fecha cuando;
    std::string con;
    auto operator<=>(const Cita&) const = default;
};

struct Usuario {
    Apodo apodo;
    int alta;
    auto operator<=>(const Usuario&) const = default;
};

struct Lectura {
    Usuario quien;
    double valor;
    auto operator<=>(const Lectura&) const = default;
};
// endregion

template <class T>
const char* categoria() {
    using R = decltype(std::declval<T>() <=> std::declval<T>());
    if (std::is_same_v<R, std::strong_ordering>) return "strong_ordering";
    if (std::is_same_v<R, std::weak_ordering>) return "weak_ordering";
    return "partial_ordering";
}

int main() {
    std::cout << "Fecha     " << categoria<Fecha>() << '\n'
              << "Cita      " << categoria<Cita>() << '\n'
              << "Usuario   " << categoria<Usuario>() << '\n'
              << "Lectura   " << categoria<Lectura>() << '\n';
    std::cout << std::boolalpha
              << (Fecha{2026, 5, 31} < Fecha{2026, 12, 1}) << ' '
              << (Lectura{{{1}, 0}, 2.0} < Lectura{{{2}, 0}, std::nan("")}) << '\n';
}
