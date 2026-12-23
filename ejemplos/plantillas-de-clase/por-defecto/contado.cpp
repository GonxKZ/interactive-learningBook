#include <cstddef>
#include <memory>
#include <print>
#include <vector>

template <typename T>
struct Cuenta {
    using value_type = T;
    Cuenta() = default;
    template <typename U>
    Cuenta(Cuenta<U> const&) {}

    T* allocate(std::size_t cuantos) {
        std::println("pide sitio para {}", cuantos);
        return std::allocator<T>{}.allocate(cuantos);
    }
    void deallocate(T* sitio, std::size_t cuantos) {
        std::println("libera el de {}", cuantos);
        std::allocator<T>{}.deallocate(sitio, cuantos);
    }
    bool operator==(Cuenta const&) const = default;
};

template <typename T>
using Contado = std::vector<T, Cuenta<T>>;

int main() {
    Contado<int> notas;
    for (int nota : {7, 9, 4}) notas.push_back(nota);
#ifdef MEZCLAR
    std::vector<int> otras = notas;
#endif
}
