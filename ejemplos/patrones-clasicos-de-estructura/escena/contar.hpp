// Cuenta las peticiones de memoria. Solo se incluye desde un archivo.
#pragma once
#include <cstdlib>
#include <new>

inline long peticiones = 0;
inline std::size_t bytes_pedidos = 0;

void* operator new(std::size_t n) {
    ++peticiones;
    bytes_pedidos += n;
    if (void* p = std::malloc(n)) return p;
    throw std::bad_alloc{};
}
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }
