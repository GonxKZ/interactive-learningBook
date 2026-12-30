#include <concepts>
#include <print>

void ver(std::integral auto, auto) { std::println("entero el primero"); }
void ver(auto, std::integral auto) { std::println("entero el segundo"); }

int main() { ver(7, 8); }
