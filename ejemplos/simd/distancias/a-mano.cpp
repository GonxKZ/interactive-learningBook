#include <cstdio>

// region: uno-a-uno
void de_uno_en_uno(int* v, int n) {
    for (int i = 3; i < n; ++i) v[i] = v[i - 3] + 1;
}
// endregion

// region: cuatro
void de_cuatro_en_cuatro(int* v, int n) {
    for (int i = 3; i + 4 <= n; i += 4) {
        int leidos[4];
        for (int c = 0; c < 4; ++c) leidos[c] = v[i - 3 + c];
        for (int c = 0; c < 4; ++c) v[i + c] = leidos[c] + 1;
    }
}
// endregion

void ensena(const char* titulo, void (*rellena)(int*, int)) {
    int v[15] = {};
    rellena(v, 15);
    std::printf("%s", titulo);
    for (int x : v) std::printf("%2d", x);
    std::puts("");
}

int main() {
    ensena("de uno en uno       ", de_uno_en_uno);
    ensena("de cuatro en cuatro ", de_cuatro_en_cuatro);
}
