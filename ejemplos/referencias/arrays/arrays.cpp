#include <cstddef>
#include <print>

void por_puntero(int const* notas) {
    std::println("un puntero de {} bytes", sizeof notas);
}
void por_referencia(int const (&notas)[3]) {
    std::println("un array de {} bytes", sizeof notas);
}
template <std::size_t N>
void de_cualquiera(int const (&)[N]) {
    std::println("un array de {} elementos", N);
}

int main() {
    int notas[3]{4, 6, 8};
    por_puntero(notas);
    por_referencia(notas);
    de_cualquiera(notas);
}
