#include <print>

void escribir() { std::println(""); }

template <typename T, typename... Ts>
void escribir(T const& primero, Ts const&... resto) {
    std::print("{} ", primero);
    escribir(resto...);
}

int main() { escribir(7, 2.5, "hola"); }
