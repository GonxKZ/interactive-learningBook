#include <stdio.h>

int cuenta = 0;

int siguiente(void) { return ++cuenta; }

int main(void) {
    printf("%d y %d\n", siguiente(), siguiente());
}
