#include <iostream>
#include <utility>
#include <vector>

int main() {
    std::cout << std::boolalpha;
    // region: usar
    std::vector<double> a(1'000'000);
    const double* antes = a.data();

    std::vector<double> b = std::move(a);
    std::cout << "un vector ocupa            " << sizeof(b) << " bytes\n";
    std::cout << "¿son el mismo objeto?      " << (&a == &b) << '\n';
    std::cout << "¿los números siguen donde estaban? " << (b.data() == antes) << '\n';
    // endregion
}
