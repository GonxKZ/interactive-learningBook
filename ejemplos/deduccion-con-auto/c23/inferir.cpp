#include <cstdio>

int main() {
    auto x = 1.5;
    int notas[3] = {4, 6, 8};
    auto p = notas;
    auto letra = 'a';
    std::printf("%zu %zu %zu\n", sizeof x, sizeof p, sizeof letra);
}
