#include <concepts>

template <typename T>
T suelta(T n) { return 2 * n; }

template <std::integral T>
T atada(T n) { return 2 * n; }

template <typename T>
    requires std::integral<T>
T con_clausula(T n) { return 2 * n; }

template int suelta(int);
template int atada(int);
template int con_clausula(int);
