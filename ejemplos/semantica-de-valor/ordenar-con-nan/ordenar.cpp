#include <algorithm>
#include <cmath>
#include <print>
#include <vector>

void escribir(const std::vector<double>& v) {
    for (double x : v) std::print("{} ", x);
    std::println("");
}

int main() {
    // region: ordenar
    std::vector<double> alturas{5, 3, std::nan(""), 4, 1, 2};
    std::sort(alturas.begin(), alturas.end());
    // endregion
    escribir(alturas);

    // region: apartar
    alturas = {5, 3, std::nan(""), 4, 1, 2};
    const auto primer_nan =
        std::partition(alturas.begin(), alturas.end(), [](double x) { return !std::isnan(x); });
    std::sort(alturas.begin(), primer_nan);
    // endregion
    escribir(alturas);
}
