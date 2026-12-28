// Solo compila con GCC 16 y -std=c++26 -freflection.
#include <array>
#include <meta>
#include <print>
#include <tuple>

struct Punto {
    float x;
    double y;
};

// region: paquete
template <class... T>
void tamanos(T... cosas) {
    template for (auto cosa : {cosas..., 'z'}) std::print("{} ", sizeof cosa);
    std::println();
}
// endregion

int main() {
    // region: tres
    tamanos(1, 2.5);
    template for (auto cosa : std::tuple{1, 2.5, 'c'}) std::print("{} ", sizeof cosa);
    template for (auto cosa : Punto{1, 2}) std::print("{} ", sizeof cosa);
    template for (constexpr int n : std::array{1, 2, 3}) std::print("{} ", sizeof(std::array<char, n>));
    // endregion
    std::println();
    // region: salir
    template for (auto cosa : {1, 2.5, 'c'}) {
        if (sizeof cosa == 8) continue;
        std::print("{} ", cosa);
    }
    // endregion
    std::println();
}
