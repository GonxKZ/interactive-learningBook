#include <cstdio>

void escribir(int n) { std::printf("el número %d\n", n); }
void escribir(char c) { std::printf("la letra %c\n", c); }

int main() {
    escribir('x');
    escribir(120);
}
