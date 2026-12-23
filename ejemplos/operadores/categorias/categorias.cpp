#include <cmath>
#include <compare>
#include <iostream>
#include <string>
#include <type_traits>

// region: nombre
template <class T>
const char* categoria() {
    using R = decltype(T() <=> T());
    if (std::is_same_v<R, std::strong_ordering>) return "strong_ordering";
    if (std::is_same_v<R, std::weak_ordering>) return "weak_ordering";
    return "partial_ordering";
}
// endregion

// region: tipos
struct Version {
    int mayor, menor;
    auto operator<=>(const Version&) const = default;
};
struct Medida {
    int hora;
    double altura;
    auto operator<=>(const Medida&) const = default;
};
// endregion

int main() {
    std::cout << "int           " << categoria<int>() << '\n'
              << "std::string   " << categoria<std::string>() << '\n'
              << "Version       " << categoria<Version>() << '\n'
              << "double        " << categoria<double>() << '\n'
              << "Medida        " << categoria<Medida>() << '\n';
    // region: nan
    const Medida buena{9, 1.5}, rota{9, std::nan("")};
    std::cout << std::boolalpha << "\nbuena < rota    " << (buena < rota)
              << "\nbuena > rota    " << (buena > rota)
              << "\nbuena == rota   " << (buena == rota)
              << "\nsin orden       " << ((buena <=> rota) == std::partial_ordering::unordered) << '\n';
    // endregion
}
