#include <print>

struct Paso { int n; };

Paso operator+(Paso x, Paso y) { return {x.n + y.n}; }
Paso operator*(Paso x, Paso y) { return {x.n * y.n}; }

Paso di(char letra) { std::print("{} ", letra); return {1}; }

int main() {
    Paso p = di('a') * di('b') + di('c') * di('d');
    std::println("= {}", p.n);
}
