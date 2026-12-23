#include <cstdio>

enum color { rojo, verde, azul };

int main() {
    color c = rojo;
    c = static_cast<color>(c + 1);
    std::printf("%d\n", c);
}
