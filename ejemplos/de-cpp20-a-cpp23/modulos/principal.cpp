#include <cstdio>

// region: principal
import notas;

int main() {
    Notas ana{{7.5, 9.0}, 2};
    std::printf("%.2f\n", media(ana));
}
// endregion
