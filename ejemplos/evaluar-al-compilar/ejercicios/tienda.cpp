#include <print>

int& puntos();
int precio = 2 * puntos();

int main() { std::println("{} {}", puntos(), precio); }
