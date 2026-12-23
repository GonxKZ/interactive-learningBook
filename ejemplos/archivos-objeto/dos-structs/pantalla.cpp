#include <cstdio>
struct Particula { double x, y, vx, vy; bool viva; int edad; };
inline int tam() { return sizeof(Particula); }

void disco();
int main() {
    disco();
    std::printf("pantalla: %d bytes\n", tam());
}
