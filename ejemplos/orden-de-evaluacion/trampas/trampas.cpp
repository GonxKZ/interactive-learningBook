#include <iostream>

int main() {
    int x = 2;
    int nota = 50;
    bool vivo = false;
    int vidas = 0;
    int puntos = 0;

    std::cout << (x & 1 == 0) << '\n';
    std::cout << (1 << 1 + x) << '\n';
    std::cout << (0 < nota < 10) << '\n';
    std::cout << vivo ? "sigue\n" : "fin\n";
    std::cout << '\n';

    vivo ? vidas : puntos = 7;
    std::cout << vidas << ' ' << puntos << '\n';
}
