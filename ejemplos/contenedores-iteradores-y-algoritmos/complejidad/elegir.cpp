#include <algorithm>
#include <functional>
#include <numeric>
#include <print>
#include <random>
#include <vector>

int main() {
    std::vector<int> notas(10'000);
    std::iota(notas.begin(), notas.end(), 0);
    std::ranges::shuffle(notas, std::mt19937{7});

    long veces = 0;
    auto mayor = [&](int a, int b) { ++veces; return a > b; };

    auto a = notas;
    std::sort(a.begin(), a.end(), mayor);
    std::println("sort          {:>6}", veces);

    veces = 0;
    auto b = notas;
    std::partial_sort(b.begin(), b.begin() + 3, b.end(), mayor);
    std::println("partial_sort  {:>6}  {} {} {}", veces, b[0], b[1], b[2]);

    veces = 0;
    auto c = notas;
    std::nth_element(c.begin(), c.begin() + 5'000, c.end(), mayor);
    std::println("nth_element   {:>6}  {}", veces, c[5'000]);
}
