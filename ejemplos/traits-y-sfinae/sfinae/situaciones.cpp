// Las situaciones de la lámina «Un fallo que se perdona y otro que no». Cada
// una cambia una cosa de `sfinae.cpp` y se elige con `-D`.
#include <print>
#include <vector>

#define DICE(quien) { std::println(quien); }

struct Hucha {
private:
    using value_type = int;
};

// La plantilla `medir`, con el fallo en un sitio distinto cada vez.
#if defined LISTA
template <typename T, typename T::value_type = 0>
void medir(T const&) DICE("la plantilla")
#elif defined DEVUELVE
template <typename T>
typename T::value_type medir(T const&) { return {}; }
#elif defined EXPRESION
template <typename T>
decltype(T().size()) medir(T const&) { return 0; }
#elif defined DOS_TIPOS
template <typename T>
void medir(T, T) DICE("la plantilla")
#elif defined CUERPO
template <typename T>
void medir(T const&) {
    typename T::value_type uno{};
    std::println("la plantilla, con un {}", uno);
}
#elif defined POR_DEFECTO
template <typename T>
void medir(T const&, int = T::cuantos) DICE("la plantilla")
#else
template <typename T>
void medir(T const&, typename T::value_type const* = nullptr) DICE("la plantilla")
#endif

#ifndef SIN_OTRA
void medir(...) DICE("la otra")
#endif

// `Envoltorio`, que con un tipo pequeño falla o se queda sin nada dentro.
#ifdef VACIA
template <typename T, bool = sizeof(T) >= 8>
struct Envoltorio {};
template <typename T>
struct Envoltorio<T, true> {
    using tipo = T;
};
#else
template <typename T>
struct Envoltorio {
    static_assert(sizeof(T) >= 8, "solo tipos grandes");
    using tipo = T;
};
#endif

template <typename T>
#ifdef CONDICION
    requires(sizeof(T) >= 8)
#endif
typename Envoltorio<T>::tipo envolver(T x) {
    std::println("la plantilla");
    return x;
}

void envolver(...) DICE("la otra")

int main() {
#if defined VECTOR
    std::vector<int> notas{7, 9};
    medir(notas);
#elif defined DOS_TIPOS
    medir(7, 2.5);
#elif defined CON_EL_SEGUNDO
    medir(7, 3);
#elif defined PRIVADO
    medir(Hucha{});
#elif defined ENVOLVER || defined VACIA || defined CONDICION
    envolver(7);
#elif defined OCHO
    envolver(7.0);
#else
    medir(7);
#endif
}
