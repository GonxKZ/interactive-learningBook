#include <print>

int notas[5]{4, 6, 8, 9, 5};

int const* primera_mayor(double limite) {
    for (int const& nota : notas)
        if (nota > limite) return &nota;
    return nullptr;
}

int const* primera_menor(double limite) {
    for (int const& nota : notas)
        if (nota < limite) return &nota;
    return nullptr;
}

int const* (*crear(int modo))(double) {
    return modo == 1 ? primera_mayor : primera_menor;
}

int main() {
    int const* (*buscar)(double) = crear(1);
    std::println("{}", *buscar(7.5));
    std::println("{}", *crear(1)(8.5));
    std::println("{}", *crear(2)(7.5));
}
