#include <stdio.h>

static int n = 7;

int main(void) {
    int n = 1;
    {
        extern int n;
        printf("%d\n", n);
    }
    return n - 1;
}
