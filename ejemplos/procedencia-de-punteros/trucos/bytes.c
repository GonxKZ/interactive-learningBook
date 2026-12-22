#include <stdio.h>
#include <string.h>

int main(void) {
    int x = 1;
    int *p = &x;
    int *q;
    unsigned char *de = (unsigned char *)&p, *a = (unsigned char *)&q;
    for (size_t i = 0; i < sizeof p; i++)
        a[i] = de[i];
    *q = 11;
    printf("%d\n", x);
}
