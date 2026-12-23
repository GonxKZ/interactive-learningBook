#include <algorithm>
#include <iostream>
#include <vector>

// region: clase
struct MasAltaQue {
    double limite;
    bool operator()(double altura) const { return altura > limite; }
};
// endregion

// region: estatica
struct Triple {
    static int operator()(int n) { return 3 * n; }
};
// endregion

int main() {
    // region: usar
    const std::vector<double> alturas{10, 9.5, 8.1, 7.2, 6.4};
    const MasAltaQue de_ocho{8};
    std::cout << std::boolalpha << de_ocho(9.5) << '\n';
    std::cout << std::ranges::count_if(alturas, de_ocho) << " por encima de 8\n";
    std::cout << std::ranges::count_if(alturas, MasAltaQue{7}) << " por encima de 7\n";

    const double limite = 7;
    std::cout << std::ranges::count_if(alturas, [limite](double a) { return a > limite; })
              << " con una lambda\n";
    // endregion
    std::cout << Triple{}(14) << '\n';
}
