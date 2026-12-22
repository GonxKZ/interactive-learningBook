#include <cstdint>
#include <print>
#include <vector>

struct Particula {
    int x;
    int v;
};

int main() {
    // region: vigilar
    std::vector<Particula> caja{{0, 3}, {10, 3}, {20, 3}, {30, 3}};
    Particula& vigilada = caja[2];
    auto antes = reinterpret_cast<std::uintptr_t>(&vigilada);
    caja.push_back({40, 3});
    auto ahora = reinterpret_cast<std::uintptr_t>(&caja[2]);
    std::println("¿sigue en el mismo sitio? {}", antes == ahora);
    // endregion
}
