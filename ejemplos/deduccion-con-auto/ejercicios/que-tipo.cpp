#include <utility>

template <class T> struct Muestra;

auto&& [a, b] = std::pair{1, 2.0};

Muestra<decltype(a)> nombre;
Muestra<decltype((a))> expresion;
