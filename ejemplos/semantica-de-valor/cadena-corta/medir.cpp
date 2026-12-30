#include <cstdlib>
#include <new>
#include <print>
#include <string>

// region: contar
std::size_t pedidos = 0;

void* operator new(std::size_t n) {
    pedidos += n;
    if (void* p = std::malloc(n)) return p;
    throw std::bad_alloc{};
}
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }
// endregion

int main() {
    // region: copiar
    std::println("un std::string mide {} bytes", sizeof(std::string));
    for (std::size_t letras : {0uz, 5uz, 15uz, 16uz, 1000uz}) {
        const std::string a(letras, 'x');
        pedidos = 0;
        const std::string b = a;
        const bool dentro = (const char*)&b <= b.data() && b.data() < (const char*)(&b + 1);
        std::println("copiar {:4} letras pide {:4} bytes, y están {}", letras, pedidos,
                     dentro ? "dentro del objeto" : "fuera");
    }
    // endregion
}
