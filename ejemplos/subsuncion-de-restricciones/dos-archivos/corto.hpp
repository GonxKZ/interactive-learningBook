#pragma once
#include "entero.hpp"

template <typename T>
concept Corto = std::integral<T> && (sizeof(T) <= 4);

char const* ver(Corto auto) { return "entero y corto"; }
