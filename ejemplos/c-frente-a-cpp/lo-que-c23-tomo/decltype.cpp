#include <cstdio>

int main() {
    int vidas = 5;
    decltype((vidas)) otra = vidas;
    otra = otra - 1;
    std::printf("%d\n", vidas);
}
