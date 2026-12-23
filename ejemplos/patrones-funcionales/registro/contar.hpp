#pragma once
// Cuenta lo que se le pide a `operator new`, y lo que malloc reserva de
// verdad con su cabecera de 8 bytes.
#include <cstdlib>
#include <malloc.h>
#include <new>

inline long peticiones = 0, bytes = 0, total = 0;

[[gnu::noinline]] void* operator new(std::size_t n) {
    void* p = std::malloc(n);
    if (p == nullptr) throw std::bad_alloc{};
    ++peticiones;
    total += static_cast<long>(n);
    bytes += static_cast<long>(malloc_usable_size(p)) + 8;
    return p;
}
[[gnu::noinline]] void operator delete(void* p) noexcept {
    if (p != nullptr) bytes -= static_cast<long>(malloc_usable_size(p)) + 8;
    std::free(p);
}
void operator delete(void* p, std::size_t) noexcept { operator delete(p); }
