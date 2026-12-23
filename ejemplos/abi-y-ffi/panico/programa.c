#include <stdio.h>

int media(int suma, int cuantas);

int main() {
    setvbuf(stdout, nullptr, _IONBF, 0);
    printf("media de 12 entre 4: %d\n", media(12, 4));
    printf("media de 12 entre 0: %d\n", media(12, 0));
}
