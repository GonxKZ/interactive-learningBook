#include <print>
#include <type_traits>

template <typename De, typename A>
void casilla(char const* de, char const* a) {
    std::println("{} -> {}: {}", de, a, std::is_convertible_v<De, A> ? "sí" : "no");
}

#define FILA(...)                                                       \
    casilla<__VA_ARGS__, char**>(#__VA_ARGS__, "char**");               \
    casilla<__VA_ARGS__, char* const*>(#__VA_ARGS__, "char* const*");   \
    casilla<__VA_ARGS__, char const**>(#__VA_ARGS__, "char const**");   \
    casilla<__VA_ARGS__, char const* const*>(#__VA_ARGS__, "char const* const*")

int main() {
    FILA(char**);
    FILA(char* const*);
    FILA(char const**);
    FILA(char const* const*);
}
