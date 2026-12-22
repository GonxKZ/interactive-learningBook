#include <stdio.h>

int main(void) {
    unsigned particulas = 3000000000u;

    long long primera = particulas * 16;
    printf("primera: %lld bytes\n", primera);

    long long segunda = (long long)particulas * 16;
    printf("segunda: %lld bytes\n", segunda);
}
