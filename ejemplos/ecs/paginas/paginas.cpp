// 200 000 entidades y 50 clases de componente. ¿Cuánto ocupan los arrays que
// dicen dónde está cada una, enteros y por páginas?
#include <algorithm>
#include <cstdint>
#include <cstdlib>
#include <memory>
#include <new>
#include <print>
#include <vector>

using std::uint32_t;
constexpr uint32_t NO_ESTA = 0xFFFFFFFF;
constexpr uint32_t ENTIDADES = 200'000, CLASES = 50;

// Lo que se ha pedido al montón y no se ha devuelto.
static std::size_t bytes = 0;
void* operator new(std::size_t n) {
    bytes += n;
    if (void* p = std::malloc(n)) return p;
    throw std::bad_alloc{};
}
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t n) noexcept {
    bytes -= n;
    std::free(p);
}

// region: entero
struct Entero {
    std::vector<uint32_t> lugar;

    uint32_t& en(uint32_t e) {
        if (lugar.empty()) lugar.resize(ENTIDADES, NO_ESTA);
        return lugar[e];
    }
};
// endregion

// region: paginas
struct PorPaginas {
    static constexpr uint32_t CABEN = 1024;  // 4 KiB
    struct Pagina {
        uint32_t lugar[CABEN];
        Pagina() { std::ranges::fill(lugar, NO_ESTA); }
    };
    std::vector<std::unique_ptr<Pagina>> paginas;

    uint32_t& en(uint32_t e) {
        const uint32_t cual = e / CABEN;
        if (cual >= paginas.size()) paginas.resize(cual + 1);
        if (!paginas[cual]) paginas[cual] = std::make_unique<Pagina>();
        return paginas[cual]->lugar[e % CABEN];
    }
};
// endregion

template <typename Disperso>
double kilobytes(uint32_t primera, uint32_t cada) {
    const std::size_t antes = bytes;
    std::vector<Disperso> todos(CLASES);
    const std::size_t vacios = bytes;
    for (Disperso& uno : todos) {
        uint32_t orden = 0;
        for (uint32_t e = primera; e < ENTIDADES; e += cada) uno.en(e) = orden++;
    }
    const std::size_t gastados = bytes - vacios;
    todos.clear();
    if (bytes != vacios) std::println("se han perdido {}", bytes - antes);
    return static_cast<double>(gastados) / 1024;
}
void fila(const char* quien, uint32_t primera, uint32_t cada) {
    std::println("{:<24}{:>10.0f}{:>14.0f}", quien,
                 kilobytes<Entero>(primera, cada),
                 kilobytes<PorPaginas>(primera, cada));
}

int main() {
    std::println("lo tiene                    entero   por páginas   (KiB)");
    fila("solo la última", ENTIDADES - 1, 1);
    fila("las últimas 1000", ENTIDADES - 1000, 1);
    fila("una de cada mil", 0, 1000);
    fila("todas", 0, 1);
}
