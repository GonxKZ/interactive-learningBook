#include <print>

template <typename... Ts>
using Ultimo = Ts...[sizeof...(Ts) - 1];

auto ultimo(auto... n) { return n...[sizeof...(n) - 1]; }

int main() {
    Ultimo<int, double, char> letra = 'x';
    std::println("{} {}", ultimo(7, 2.5, "hola"), letra);
}
