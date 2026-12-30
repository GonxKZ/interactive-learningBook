#include <print>

consteval int cifra(char c) {
    if (c >= '0' && c <= '9') return c - '0';
    if (c >= 'a' && c <= 'f') return c - 'a' + 10;
    throw "las cifras van de 0 a 9 y de a a f";
}

consteval int color(const char* texto) {
    if (*texto++ != '#') throw "un color empieza por #";
    int valor = 0;
    for (int i = 0; i < 6; ++i) valor = valor * 16 + cifra(texto[i]);
    if (texto[6] != '\0') throw "sobran cifras";
    return valor;
}

int main() {
    int rojo = color("#d01c1g");
    std::println("{} {} {}", rojo >> 16, rojo >> 8 & 255, rojo & 255);
}
