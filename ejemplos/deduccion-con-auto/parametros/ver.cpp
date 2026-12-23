#include <print>

void ver(auto x) { std::println("{} ocupa {}", x, sizeof(x)); }

int main() {
    ver(1);
    ver(2.5);
    ver("hola");
    ver(7);

    auto mayor = [](auto a, auto b) { return a > b ? a : b; };
    std::println("{} {}", mayor(3, 7), mayor(1, 2.5));
}
