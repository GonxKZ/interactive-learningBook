#include <stdio.h>

// region: restas
void restas(int a, int b) {
    while (a != b) {
        if (a > b) {
            a = a - b;
        } else {
            b = b - a;
        }
    }
}
// endregion

int main(void) {
    restas(5, 0);
    printf("se ha parado\n");
    return 0;
}
