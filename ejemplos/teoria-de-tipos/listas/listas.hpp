#pragma once
#include <algorithm>
#include <type_traits>
#include <vector>

template <class T>
std::vector<T> al_reves(std::vector<T> v) {
    std::ranges::reverse(v);
    return v;
}

template <class T>
std::vector<T> sin_primero(std::vector<T> v) {
    if (!v.empty()) v.erase(v.begin());
    return v;
}

template <class T>
std::vector<T> ordenada(std::vector<T> v) {
    std::ranges::sort(v);
    return v;
}

template <class T>
std::vector<T> solo_pares(std::vector<T> v) {
    if constexpr (std::is_integral_v<T>)
        std::erase_if(v, [](T x) { return x % 2 != 0; });
    return v;
}
