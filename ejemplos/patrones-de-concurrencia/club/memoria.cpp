// Cuenta las peticiones de memoria de todo el programa y lo que suman.
#include <malloc.h>

#include "club.hpp"

void* operator new(std::size_t n) {
    void* p = std::malloc(n);
    if (p == nullptr) throw std::bad_alloc{};
    ++peticiones_de_memoria;
    const long ahora = pedido += long(malloc_usable_size(p) + 8);
    long mayor = lo_mas_pedido;
    while (ahora > mayor &&
           !lo_mas_pedido.compare_exchange_weak(mayor, ahora)) {
    }
    return p;
}
void operator delete(void* p) noexcept {
    if (p != nullptr) pedido -= long(malloc_usable_size(p) + 8);
    std::free(p);
}
void operator delete(void* p, std::size_t) noexcept { operator delete(p); }
