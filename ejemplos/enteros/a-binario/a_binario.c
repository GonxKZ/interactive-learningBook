#include <stdio.h>

int main(void) {
    int n = 77;
    char cifras[] = "00000000";
    int lugar = 7;
    while (n > 0) {
        cifras[lugar] = '0' + n % 2;
        n = n / 2;
        lugar = lugar - 1;
    }
    printf("%s\n", cifras);
}
