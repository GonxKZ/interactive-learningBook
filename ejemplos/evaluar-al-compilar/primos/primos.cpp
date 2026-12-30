#include <algorithm>
#include <array>
#include <print>
#include <vector>

constexpr std::vector<int> primos_hasta(int limite) {
    std::vector<bool> tachado(limite + 1);
    std::vector<int> primos;
    for (int n = 2; n <= limite; ++n) {
        if (tachado[n]) continue;
        primos.push_back(n);
        for (int m = n * n; m <= limite; m += n) tachado[m] = true;
    }
    return primos;
}

constexpr auto tabla = [] {
    std::array<int, primos_hasta(100).size()> copia{};
    std::ranges::copy(primos_hasta(100), copia.begin());
    return copia;
}();

int main() {
    std::println("{} primos, el último {}", tabla.size(), tabla.back());
}
