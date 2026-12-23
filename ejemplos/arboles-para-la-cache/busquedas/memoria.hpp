#pragma once
#include <cstddef>
#include <cstdlib>
#include <memory>
#include <sys/mman.h>

struct Soltar {
    void operator()(int* p) const { std::free(p); }
};
using Casillas = std::unique_ptr<int[], Soltar>;

// region: pedir
constexpr std::size_t GRANDE = std::size_t{2} << 20;

inline std::size_t redondear(std::size_t n) { return (n * sizeof(int) + GRANDE - 1) / GRANDE * GRANDE; }

// Sitio para n enteros, que empieza donde puede empezar una página de 2 MiB.
inline Casillas pedir(std::size_t n) {
    return Casillas(static_cast<int*>(std::aligned_alloc(GRANDE, redondear(n))));
}

// Con los datos ya puestos, le pide a Linux que cambie las páginas de 4 KiB por páginas de 2 MiB.
inline bool agrandar(const Casillas& t, std::size_t n) {
    madvise(t.get(), redondear(n), MADV_HUGEPAGE);
    return madvise(t.get(), redondear(n), MADV_COLLAPSE) == 0;
}
// endregion
