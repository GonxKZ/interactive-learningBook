#include <cstdio>
#include <string>
#include <type_traits>
#include <utility>
#include <vector>

// region: tipos
struct Prometido {
    static inline long copias = 0, movimientos = 0;
    std::string texto = "cuarenta caracteres, que no caben dentro";

    Prometido() = default;
    Prometido(const Prometido& o) : texto(o.texto) { ++copias; }
    Prometido(Prometido&& o) noexcept : texto(std::move(o.texto)) { ++movimientos; }
};

struct SinPromesa {
    static inline long copias = 0, movimientos = 0;
    std::string texto = "cuarenta caracteres, que no caben dentro";

    SinPromesa() = default;
    SinPromesa(const SinPromesa& o) : texto(o.texto) { ++copias; }
    SinPromesa(SinPromesa&& o) : texto(std::move(o.texto)) { ++movimientos; }
};
// endregion

// region: comprobar
static_assert(std::is_nothrow_move_constructible_v<Prometido>);
static_assert(!std::is_nothrow_move_constructible_v<SinPromesa>);
// endregion

// region: llenar
template <class T>
void llenar(const char* nombre) {
    std::vector<T> v;
    for (int i = 0; i < 1000; ++i) v.emplace_back();
    std::printf("%-14s %5ld copias %5ld movimientos\n", nombre, T::copias, T::movimientos);
}
// endregion

int main() {
    llenar<Prometido>("con noexcept");
    llenar<SinPromesa>("sin noexcept");
}
