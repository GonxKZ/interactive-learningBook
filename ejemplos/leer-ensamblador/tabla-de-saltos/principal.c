#include <stdio.h>

long cuenta(int orden, long a, long b);

int main(void) {
    for (int orden = 0; orden < 9; orden++) {
        printf("%d: %ld\n", orden, cuenta(orden, 12, 5));
    }
}
