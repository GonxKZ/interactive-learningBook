#include "oculta.hpp"

template <typename T>
T media(T const* datos, int cuantos) {
    T suma{};
    for (int i = 0; i < cuantos; ++i) suma += datos[i];
    return suma / static_cast<T>(cuantos);
}

template float media<float>(float const*, int);
template double media<double>(double const*, int);
