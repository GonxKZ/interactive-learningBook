#include <compare>
#include <iostream>

// region: clase
struct Fraccion {
    long long num, den;
    auto operator<=>(const Fraccion&) const = default;
};
// endregion

int main() {
    // region: preguntar
    const Fraccion mitad{1, 2}, tercio{1, 3}, dos_cuartos{2, 4};
    std::cout << std::boolalpha
              << "1/2 < 1/3    " << (mitad < tercio) << '\n'
              << "1/2 == 2/4   " << (mitad == dos_cuartos) << '\n';
    // endregion
}
