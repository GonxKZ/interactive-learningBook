#include <algorithm>
#include <functional>
#include <numeric>
#include <print>
#include <vector>

int main() {
    std::vector<double> precios{1.5, 2.5, 3.5};
    auto a = std::accumulate(precios.begin(), precios.end(), 0);
    auto b = std::accumulate(precios.begin(), precios.end(), 0.0);
    auto c = std::ranges::fold_left(precios, 0, std::plus{});
    std::println("{} {} {}", a, b, c);
}
