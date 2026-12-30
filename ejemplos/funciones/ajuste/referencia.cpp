#include <cstdio>

int sumar(const int (&notas)[3]) {
    int total = 0;
    for (int nota : notas) total += nota;
    return total;
}

int main() {
    int tres[3] = {5, 6, 7};
    int cuatro[4] = {5, 6, 7, 8};
    std::printf("%d\n", sumar(tres));
    std::printf("%d\n", sumar(cuatro));
}
