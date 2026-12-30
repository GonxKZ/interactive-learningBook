#pragma once
#include <cstdlib>
#include <new>

// region: falla
// Cuántas peticiones de memoria se conceden antes de negar una.
// Con un número negativo se conceden todas.
inline int concedidas = -1;

void* operator new(std::size_t bytes) {
    if (concedidas == 0) throw std::bad_alloc{};
    if (concedidas > 0) --concedidas;
    if (void* p = std::malloc(bytes)) return p;
    throw std::bad_alloc{};
}
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }
// endregion
