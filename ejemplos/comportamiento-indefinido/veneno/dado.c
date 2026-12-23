#include <stdio.h>

int main(void) {
    int dado;
    if (dado < 3) puts("ha salido menos de 3");
    if (dado >= 3) puts("ha salido 3 o más");
    printf("%d %d\n", dado, dado);
}
