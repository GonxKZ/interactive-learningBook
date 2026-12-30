#include <print>
#include <ranges>
#include <vector>

namespace cine {
struct Rollo { int fotos[3]; };
int const* begin(Rollo const& rollo) { return rollo.fotos; }
}

int main() {
    int precios[]{8, 5};
    std::vector notas{7, 9, 4};
    cine::Rollo rollo{{1, 2, 3}};
    std::println("{}", *std::ranges::begin(precios));
    std::println("{}", *std::ranges::begin(notas));
    std::println("{}", *std::ranges::begin(rollo));
#ifdef TEMPORAL
    auto primera = std::ranges::begin(std::vector{7, 9, 4});
#endif
#ifdef LA_DE_SIEMPRE
    [[maybe_unused]] auto primera = std::begin(std::vector{7, 9, 4});
#endif
}
