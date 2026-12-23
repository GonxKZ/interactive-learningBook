#pragma once

template <typename T>
T maximo(T a, T b) {
#ifdef DEPURAR
    return a < b ? a : b;
#else
    return a < b ? b : a;
#endif
}
