#include <cmath>
#include <print>

#define ESCRIBE(cuenta) std::println("{} da {}", #cuenta, cuenta)

int main() {
    int edad = 25;
    ESCRIBE(edad / 2);
    ESCRIBE(edad % 2);
    ESCRIBE(edad / 2.0);
    ESCRIBE(-7 / 2);
    ESCRIBE(-7 % 2);
    ESCRIBE(std::fmod(25.0, 2));
    short corto = 1;
    ESCRIBE(sizeof(corto));
    ESCRIBE(sizeof(corto + corto));
}
