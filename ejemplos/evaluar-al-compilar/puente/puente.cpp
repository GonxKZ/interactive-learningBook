#include <type_traits>

consteval int doble(int n) { return 2 * n; }

constexpr int con_la_funcion(int n) {
    if (std::is_constant_evaluated()) return doble(n);
    return n + n;
}

constexpr int con_la_sentencia(int n) {
    if consteval { return doble(n); }
    return n + n;
}
