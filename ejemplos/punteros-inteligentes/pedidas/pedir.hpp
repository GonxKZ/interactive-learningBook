#pragma once
#include <cstdio>
#include <cstdlib>
#include <new>

// Avisa de cada petición de memoria y de cada devolución.
void* operator new(std::size_t n) {
    std::printf("    pide %zu\n", n);
    if (void* p = std::malloc(n)) return p;
    throw std::bad_alloc{};
}
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t n) noexcept {
    std::printf("    devuelve %zu\n", n);
    std::free(p);
}
