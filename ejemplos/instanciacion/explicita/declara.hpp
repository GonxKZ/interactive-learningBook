#pragma once

template <typename T>
T maximo(T a, T b) {
    return a < b ? b : a;
}

extern template int maximo<int>(int, int);
