#include <algorithm>
#include <cstdio>
#include <initializer_list>

// region: contar
// De todas las funciones ((a·k + b) mod p) mod m con a distinto de 0,
// cuántas mandan x e y a la misma casilla.
int chocan(int x, int y, int p, int m) {
    int veces = 0;
    for (int a = 1; a < p; ++a)
        for (int b = 0; b < p; ++b)
            veces += ((a * x + b) % p) % m == ((a * y + b) % p) % m;
    return veces;
}
// endregion

int main() {
    const int p = 101;
    std::printf("p = %d, %d funciones\n", p, p * (p - 1));
    std::puts("casillas   la pareja con menos   la pareja con más   tope, funciones / m");
    for (int m : {2, 7, 10, 16}) {
        int menos = p * p, mas = 0;
        for (int x = 0; x < p; ++x)
            for (int y = x + 1; y < p; ++y) {
                const int veces = chocan(x, y, p, m);
                menos = std::min(menos, veces);
                mas = std::max(mas, veces);
            }
        std::printf("%8d %21d %19d %21.1f\n", m, menos, mas, double(p * (p - 1)) / m);
    }
}
