#pragma once
#include <array>
#include <cstddef>
#include <cstdio>
#include <cstdlib>
#include <new>

// Cambia el `new` y el `delete` del programa por otros que numeran los trozos y cuentan lo que se hace con cada uno. La
// memoria es la de siempre, la de `malloc` y `free`, así que devolver dos veces el mismo trozo acaba como acababa.
struct Trozos {
    struct Uno {
        void* donde;
        bool devuelto;
    };
    std::array<Uno, 8> todos{};
    std::size_t cuantos = 0;
    bool contando = false;
    bool sin_memoria = false;

    // El número de un trozo, o un cero si no se ha pedido mientras se contaba.
    int cual(void* p) const {
        for (std::size_t i = 0; i < cuantos; ++i)
            if (todos[i].donde == p) return int(i) + 1;
        return 0;
    }
};

inline Trozos trozos;

void* operator new(std::size_t bytes) {
    if (trozos.contando && trozos.sin_memoria) {
        std::printf("    se piden %zu bytes y no hay\n", bytes);
        throw std::bad_alloc{};
    }
    void* p = std::malloc(bytes);
    if (p == nullptr) throw std::bad_alloc{};
    if (!trozos.contando) return p;
    if (const int i = trozos.cual(p); i > 0) {
        trozos.todos[std::size_t(i) - 1].devuelto = false;
        std::printf("    se piden %zu bytes y vuelve a tocar el trozo %d\n", bytes, i);
        return p;
    }
    trozos.todos[trozos.cuantos++] = {p, false};
    std::printf("    se piden %zu bytes, el trozo %zu\n", bytes, trozos.cuantos);
    return p;
}

void operator delete(void* p) noexcept {
    if (const int i = trozos.cual(p); i > 0) {
        bool& devuelto = trozos.todos[std::size_t(i) - 1].devuelto;
        std::printf("    se devuelve el trozo %d%s\n", i, devuelto ? ", que ya estaba devuelto" : "");
        devuelto = true;
    }
    std::free(p);
}
void operator delete(void* p, std::size_t) noexcept { operator delete(p); }
