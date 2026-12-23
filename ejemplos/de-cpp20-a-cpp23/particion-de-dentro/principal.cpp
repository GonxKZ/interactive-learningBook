#include <cstdio>
import notas;

int main() {
    Notas ana{{7.5, 9.0}, 2};
    std::printf("%.2f de media y %.1f la mejor\n", media(ana), mejor(ana));
}
