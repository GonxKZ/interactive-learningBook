#include <cstddef>
#include <print>
#include <vector>

struct Lista {
    Lista(std::size_t cuantos, int valor) {
        std::println("{} veces {}", cuantos, valor);
    }
    template <typename I>
    Lista(I, I) {
        std::println("desde un sitio hasta otro");
    }
};

int main() {
    Lista a(3, 7);
    std::vector<int> b(3, 7);
    std::println("{}", b);
}
