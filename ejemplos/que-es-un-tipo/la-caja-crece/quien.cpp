#include <cstdint>
#include <cstdio>
#include <vector>

struct Particula {
    int x;
    int v;
};

int main() {
    std::vector<Particula> caja{{7, 3}};
    Particula& primera = caja[0];
    auto donde = reinterpret_cast<std::uintptr_t>(&primera);
    std::printf("caben %zu\n", caja.capacity());
    caja.push_back({20, 5});
    std::printf("caben %zu\n", caja.capacity());
    std::printf("leído     %08x\n", static_cast<unsigned>(primera.x));
    std::printf("dirección %08x\n", static_cast<unsigned>(donde >> 12));
}
