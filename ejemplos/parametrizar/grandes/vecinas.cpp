#include <algorithm>
#include <cstdint>
#include <cstdlib>
#include <print>
#include <random>
#include <vector>

template <int Bytes>
struct Ficha {
    int clave;
    char resto[Bytes - 4];
};

long comparaciones, vecinas;
std::uintptr_t antes_a, antes_b;

void apuntar(void const* a, void const* b, std::uintptr_t tamano) {
    auto esta_cerca = [&](std::uintptr_t x, std::uintptr_t y) { return x - y <= tamano || y - x <= tamano; };
    auto x = reinterpret_cast<std::uintptr_t>(a), y = reinterpret_cast<std::uintptr_t>(b);
    ++comparaciones;
    if (esta_cerca(x, antes_a) && esta_cerca(y, antes_b)) ++vecinas;
    antes_a = x;
    antes_b = y;
}

template <int Bytes>
int con_qsort(void const* a, void const* b) {
    apuntar(a, b, Bytes);
    int x = static_cast<Ficha<Bytes> const*>(a)->clave, y = static_cast<Ficha<Bytes> const*>(b)->clave;
    return (x > y) - (x < y);
}

template <int Bytes>
void medir() {
    std::mt19937 azar(1);
    std::vector<Ficha<Bytes>> fichas(100'000);
    for (auto& ficha : fichas) ficha.clave = static_cast<int>(azar());
    auto otras = fichas;

    comparaciones = vecinas = 0;
    std::qsort(fichas.data(), fichas.size(), Bytes, con_qsort<Bytes>);
    std::print("{:2} bytes: qsort {:3.0f} %", Bytes, 100.0 * vecinas / comparaciones);

    comparaciones = vecinas = 0;
    std::sort(otras.begin(), otras.end(), [](auto const& a, auto const& b) {
        apuntar(&a, &b, Bytes);
        return a.clave < b.clave;
    });
    std::println(", std::sort {:3.0f} %", 100.0 * vecinas / comparaciones);
}

int main() {
    medir<8>();
    medir<32>();
    medir<36>();
    medir<64>();
}
