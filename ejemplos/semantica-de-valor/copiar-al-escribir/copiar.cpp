#include <cstdlib>
#include <new>
#include <cstdio>
#include <string>

std::size_t pedidos = 0;

void* operator new(std::size_t n) {
    pedidos += n;
    if (void* p = std::malloc(n)) return p;
    throw std::bad_alloc{};
}
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }

int main() {
    // region: copiar
    std::printf("un std::string mide %zu bytes\n", sizeof(std::string));
    std::string a(1000, 'x');
    pedidos = 0;
    std::string b = a;
    std::printf("copiar mil letras pide %zu bytes\n", pedidos);
    pedidos = 0;
    b[0] = 'y';
    std::printf("cambiar una pide %zu bytes\n", pedidos);
    // endregion
}
