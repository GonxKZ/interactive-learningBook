#include <print>

auto llamar(auto f, auto x) { return f(x); }

void subir(int& nota) { ++nota; }

int main() {
    int nota = 7;
    subir(nota);
    llamar(subir, nota);
    std::println("{}", nota);
}
