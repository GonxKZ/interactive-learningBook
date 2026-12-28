#include "llenar.hpp"
#include <cstdlib>
#include <new>
#include <print>

long bytes = 0, peticiones = 0;
void* operator new(std::size_t n) {
    ++peticiones;
    bytes += long(n);
    return std::malloc(n);
}
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }

template <typename Lista>
void medir(char const* que) {
    bytes = peticiones = 0;
    Lista lista;
    llenar(lista);
    std::println("{:9} {:7} peticiones, {:.0f} bytes por figura", que,
                 peticiones, double(bytes) / cuantas);
}

int main() {
    medir<con_plantilla::Lista>("plantilla");
    medir<con_variant::Lista>("variant");
    medir<con_virtual::Lista>("virtual");
}
