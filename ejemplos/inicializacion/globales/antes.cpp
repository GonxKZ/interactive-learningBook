#include <print>

int leer_vidas();

extern int vidas;
int corazones = 2 * vidas;
int vidas = leer_vidas();

int leer_vidas() { return 3; }

int main() { std::println("{} {}", vidas, corazones); }
