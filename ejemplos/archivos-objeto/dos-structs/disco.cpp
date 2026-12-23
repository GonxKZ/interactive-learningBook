#include <cstdio>
struct Particula { float x, y, vx, vy; bool viva; int edad; };
inline int tam() { return sizeof(Particula); }

void disco() { std::printf("disco: %d bytes\n", tam()); }
