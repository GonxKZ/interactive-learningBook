#include <print>

void mostrar(int const* nota) {
    if (nota == nullptr) std::println("no se ha presentado");
    else std::println("{}", *nota);
}

int main() {
    int nota = 7;
    mostrar(&nota);
    mostrar(nullptr);
}
