#include <array>

constexpr auto cuadrados = [] {
    std::array<int, 10'000> t{};
    for (int i = 0; i < 10'000; ++i) t[i] = i * i;
    return t;
}();

int cuadrado(int n) { return cuadrados[n]; }
