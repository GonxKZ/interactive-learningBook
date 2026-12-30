#include <print>

struct Numero { int valor; };

Numero operator+(Numero x, Numero y) { return {x.valor + y.valor}; }
Numero operator*(Numero x, Numero y) { return {x.valor * y.valor}; }

Numero a() { std::print("a "); return {2}; }
Numero b() { std::print("b "); return {3}; }
Numero c() { std::print("c "); return {4}; }

int main() {
    Numero total = a() + b() * c();
    std::println("= {}", total.valor);
}
