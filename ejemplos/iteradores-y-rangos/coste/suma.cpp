#include <ranges>
#include <span>

long con_vistas(std::span<int const> v) {
    long total = 0;
    auto par = [](int n) { return n % 2 == 0; };
    auto cuadrado = [](int n) { return n * n; };
    for (int n :
         v | std::views::filter(par) | std::views::transform(cuadrado))
        total += n;
    return total;
}

long a_mano(std::span<int const> v) {
    long total = 0;
    for (int n : v)
        if (n % 2 == 0) total += n * n;
    return total;
}
