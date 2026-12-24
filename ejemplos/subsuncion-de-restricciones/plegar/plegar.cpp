#include <concepts>
#include <print>

template <typename... Ts>
    requires (std::integral<Ts> && ...)
void ver(Ts...) { std::println("enteros"); }

template <typename... Ts>
    requires (std::signed_integral<Ts> && ...)
void ver(Ts...) { std::println("enteros con signo"); }

int main() { ver(1, 2); }
