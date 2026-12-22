#include <stdio.h>

struct particula {
    int x;
    int v;
};

int main(void) {
    struct particula caja[] = {{0, 1}, {3, -1}, {7, 1}, {9, -1}};
    FILE *f = fopen("caja.bin", "wb");
    fwrite(caja, sizeof caja[0], 4, f);
    fclose(f);
}
