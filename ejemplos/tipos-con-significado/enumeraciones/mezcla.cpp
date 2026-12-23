#include <print>

enum color { rojo, verde, azul };
enum forma { circulo, cuadrado, triangulo };

int main() {
    color c = rojo;
    std::println("{}", c + 1);
    std::println("{}", c >= triangulo);
}
