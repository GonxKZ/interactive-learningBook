#include <print>

void pintar(int color) { std::println("el color {}", color); }
void pintar(double grosor) { std::println("un trazo de {}", grosor); }

int main() {
    pintar(3);
    pintar(0.5);
    pintar('A');
    pintar(0.5F);
}
