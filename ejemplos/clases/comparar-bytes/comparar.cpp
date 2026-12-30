#include <cstring>
#include <iostream>

struct Pedido {
    int gramos;
    bool servido;

    bool operator==(const Pedido&) const = default;
};

int main() {
    Pedido a;
    Pedido b;
    std::memset(&a, 0x00, sizeof a);  // lo que hubiera antes en cada sitio
    std::memset(&b, 0xff, sizeof b);

    a.gramos = 250;
    a.servido = false;
    b.gramos = 250;
    b.servido = false;

    std::cout << std::boolalpha;
    std::cout << "a == b                         " << (a == b) << '\n';
    std::cout << "std::memcmp(&a, &b, 8) == 0    " << (std::memcmp(&a, &b, sizeof a) == 0) << '\n';
}
