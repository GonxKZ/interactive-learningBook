#include <print>

struct Caja {
    Caja(short) {}
};

void uno(short) { std::println("exacta"); }
void uno(int) { std::println("promoción"); }

void dos(int) { std::println("promoción"); }
void dos(long) { std::println("conversión"); }

void tres(long) { std::println("conversión"); }
void tres(Caja) { std::println("constructor"); }

void cuatro(Caja) { std::println("constructor"); }
void cuatro(...) { std::println("puntos suspensivos"); }

int main() {
    short x = 7;
    uno(x);
    dos(x);
    tres(x);
    cuatro(x);
}
