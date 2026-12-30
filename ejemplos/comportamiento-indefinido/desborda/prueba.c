#include <limits.h>
#include <stdio.h>

bool crece(int x);
int doble_y_mitad(int x);

int main(void) {
    printf("%d  %d\n", crece(INT_MAX), doble_y_mitad(1'500'000'000));
}
