#include <cstdlib>
#include <new>
#include <print>
#include <vector>

// region: contar
long pedidos = 0;

void* operator new(std::size_t bytes) {
    pedidos += bytes;
    if (void* p = std::malloc(bytes)) return p;
    throw std::bad_alloc{};
}
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }

int main() {
    std::vector<double> a(1000), b(1000);

    pedidos = 0;
    a = b;
    std::println("a = b                  pide {} bytes", pedidos);

    pedidos = 0;
    std::vector<double> copia{b};
    a.swap(copia);
    std::println("copiar e intercambiar  pide {} bytes", pedidos);
}
// endregion
