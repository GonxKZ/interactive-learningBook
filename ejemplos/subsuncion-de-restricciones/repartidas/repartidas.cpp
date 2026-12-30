#include <concepts>
#include <print>

template <typename T>
concept Corto = sizeof(T) <= 4;

template <std::integral T>
void ver(T) requires Corto<T> { std::println("entero y corto"); }

template <typename T>
    requires std::integral<T>
void ver(T) { std::println("entero"); }

int main() {
    ver(7);
    ver(7LL);
}
