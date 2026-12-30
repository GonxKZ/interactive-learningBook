#ifndef PEDIR_HPP
#define PEDIR_HPP
#include <cstddef>
#include <cstdlib>
#include <new>

// Cuenta los bytes que se piden con `new`. Vale también para C++98.
static std::size_t pedidos = 0;

void* operator new(std::size_t n) throw(std::bad_alloc) {
    pedidos += n;
    if (void* p = std::malloc(n)) return p;
    throw std::bad_alloc();
}
void operator delete(void* p) throw() { std::free(p); }

static std::size_t desde_antes() {
    static std::size_t antes = 0;
    const std::size_t n = pedidos - antes;
    antes = pedidos;
    return n;
}
#endif
