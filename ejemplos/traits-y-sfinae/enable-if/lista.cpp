#include <cstddef>
#include <print>
#include <type_traits>
#include <vector>

struct Lista {
    Lista(std::size_t cuantos, int valor) {
        std::println("{} veces {}", cuantos, valor);
    }
    template <typename I, std::enable_if_t<!std::is_integral_v<I>, int> = 0>
    Lista(I, I) {
        std::println("desde un sitio hasta otro");
    }
};

int main() {
    Lista a(3, 7);
    std::vector notas{7, 9};
    Lista b(notas.begin(), notas.end());
}
