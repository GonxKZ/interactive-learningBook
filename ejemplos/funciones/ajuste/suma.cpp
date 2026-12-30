#include <cstdio>

int sumar(int notas[10]) {
    int total = 0;
    for (int i = 0; i < 10; ++i) total += notas[i];
    return total;
}

int main() {
    int tres[3] = {5, 6, 7};
    std::printf("%d\n", sumar(tres));
}
