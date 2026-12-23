#pragma once
#include <cstddef>
#include <cstdlib>
#include <new>

// Cuenta los bytes que se piden con `new`.
inline std::size_t pedidos = 0;

void* operator new(std::size_t n) {
    pedidos += n;
    if (void* p = std::malloc(n)) return p;
    throw std::bad_alloc{};
}
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }

// Los que se han pedido desde la última vez que se preguntó.
inline std::size_t desde_antes() {
    static std::size_t antes = 0;
    const std::size_t n = pedidos - antes;
    antes = pedidos;
    return n;
}
