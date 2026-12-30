#include <print>

constexpr int media(const int* notas, int cuantas) {
    int suma = 0;
    for (int i = 0; i < cuantas; ++i) suma += notas[i];
    return suma / cuantas;
}

constexpr int notas[]{7, 5, 9};
static_assert(media(notas, 3) == 7);

int main(int argc, char**) {
    std::println("{}", media(notas, argc - 1));
}
