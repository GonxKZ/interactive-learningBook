#include <print>

void poner_vidas(int cuantas) { std::println("{} vidas", cuantas); }
void poner_vidas(double) = delete("las vidas van enteras");

int main() {
    poner_vidas(2.7);
}
