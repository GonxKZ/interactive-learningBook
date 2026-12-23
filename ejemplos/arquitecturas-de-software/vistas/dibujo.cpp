#include <fstream>
#include <iostream>

int main() {
    std::string nombre;
    std::getline(std::ifstream("/proc/self/comm"), nombre);
    float x, y;
    int puntos = 0;
    while (std::cin >> x >> y) ++puntos;
    std::cout << "  proceso  " << nombre << ", y le han llegado " << puntos << " puntos\n";
}
