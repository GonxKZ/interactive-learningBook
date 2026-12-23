#include <print>

struct Segundos { double valor; };
struct Fotogramas { int valor; };

void esperar(Segundos s) { std::println("espera {} segundos", s.valor); }
void esperar(Fotogramas f) { std::println("espera {} fotogramas", f.valor); }

int main() {
    esperar(Segundos{2});
    esperar(Fotogramas{2});
}
