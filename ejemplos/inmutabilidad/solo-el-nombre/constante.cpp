#include <cstdio>

struct Buzon {
    int *carta;
};

int main() {
    // region: referencia
    int x = 3;
    const int &vista = x;
    x = 4;
    printf("la vista: %d\n", vista);
    // endregion

    int carta = 1;
    const Buzon buzon{&carta};
    *buzon.carta = 2;
    printf("la carta del buzón const: %d\n", *buzon.carta);
}
