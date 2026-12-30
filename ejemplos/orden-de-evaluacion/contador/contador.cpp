#include <print>

struct Numero { int valor; };

Numero operator+(Numero x, Numero y) { return {x.valor + y.valor}; }
Numero operator*(Numero x, Numero y) { return {x.valor * y.valor}; }

int i = 1;

Numero a() { return {++i}; }
Numero b() { return {++i}; }
Numero c() { return {++i}; }

int main() {
    Numero total = a() + b() * c();
    std::println("sale {}, y en i queda {}", total.valor, i);
}
