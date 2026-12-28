#include <print>

template <typename... Ts>
void escribir(Ts const&... valores) {
    (std::print("{} ", valores), ...);
    std::println("");
}

int main() { escribir(7, 2.5, "hola"); }
