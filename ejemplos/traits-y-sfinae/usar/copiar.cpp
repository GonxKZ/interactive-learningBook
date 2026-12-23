#include <cstring>
#include <print>
#include <string>
#include <type_traits>

template <typename T>
void copiar(T const* desde, int cuantos, T* hasta) {
    if constexpr (std::is_trivially_copyable_v<T>) {
        std::memcpy(hasta, desde, cuantos * sizeof(T));
        std::println("de una vez");
    } else {
        for (int i = 0; i < cuantos; ++i) hasta[i] = desde[i];
        std::println("uno a uno");
    }
}

struct Punto {
    double x, y;
};

int main() {
    Punto puntos[3]{{1, 2}, {3, 4}, {5, 6}}, otros[3];
    std::string nombres[2]{"Ana", "Eva"}, iguales[2];
    copiar(puntos, 3, otros);
    copiar(nombres, 2, iguales);
    std::println("{} {}", otros[2].y, iguales[1]);
}
