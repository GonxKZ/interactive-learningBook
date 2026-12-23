#include <array>
#include <functional>
#include <print>
#include <vector>

int doble(int n) { return 2 * n; }

struct Tabla {
    std::array<int, 1000> cuadrados{};
    Tabla() {
        for (int i = 0; i < 1000; ++i) cuadrados[i] = i * i;
    }
    int operator()(int n) const { return cuadrados[n]; }
};

int main() {
    int extra = 100;
    std::vector<std::function<int(int)>> v;
    v.push_back(doble);
    v.push_back([extra](int n) { return n + extra; });
    v.push_back(Tabla{});
    for (auto const& f : v) std::println("{} en {} bytes", f(7), sizeof f);
    std::println("la tabla mide {}", sizeof(Tabla));
}
