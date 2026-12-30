#include <cstdio>

void escribir(int n) { std::printf("%d ", n); }
void escribir(double n) { std::printf("%g ", n); }

template <typename... Ts>
void escribir_todos(Ts... n) {
    int hecho[] = {0, (escribir(n), 0)...};
    (void)hecho;
}

int main() { escribir_todos(7, 2.5, 9); }
