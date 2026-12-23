#include <print>

void dividir(int* notas, int cuantas, int const* entre) {
    for (int i = 0; i < cuantas; ++i) notas[i] /= *entre;
}

int main() {
    int notas[4]{10, 20, 30, 40};
    dividir(notas, 4, &notas[0]);
    std::println("{} {} {} {}", notas[0], notas[1], notas[2], notas[3]);
}
