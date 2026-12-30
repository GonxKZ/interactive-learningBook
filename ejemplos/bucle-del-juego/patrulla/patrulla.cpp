#include <cstdlib>
#include <generator>
#include <new>
#include <print>

// Todo lo que se pide al montón en este programa pasa por aquí.
std::size_t pedido = 0;
void* operator new(std::size_t bytes) {
    pedido += bytes;
    if (void* p = std::malloc(bytes)) return p;
    throw std::bad_alloc{};
}
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }

// region: de-un-tiron
// Va de 0 a 3 y vuelve, y se para después de cada metro.
std::generator<int> patrulla() {
    while (true) {
        for (int x = 0; x < 3; x++) co_yield x;
        for (int x = 3; x > 0; x--) co_yield x;
    }
}
// endregion

// region: por-pasos
struct Guardia {
    int x = 0;
    bool vuelve = false;
};

int un_paso(Guardia& g) {
    int donde = g.x;
    g.x += g.vuelve ? -1 : 1;
    if (g.x == 3) g.vuelve = true;
    if (g.x == 0) g.vuelve = false;
    return donde;
}
// endregion

int main() {
    Guardia guardia;
    for (int i = 0; i < 8; i++) std::print("{} ", un_paso(guardia));
    std::println(" la struct ocupa {} bytes", sizeof guardia);

    pedido = 0;
    auto camino = patrulla();
    std::size_t marco = pedido;
    auto sitio = camino.begin();
    for (int i = 0; i < 8; i++, ++sitio) std::print("{} ", *sitio);
    std::println(" la corutina ha pedido {} bytes", marco);
}
