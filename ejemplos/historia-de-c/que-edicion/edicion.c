#include <stdio.h>

int main(void) {
#ifdef __STDC_VERSION__
    printf("%ld\n", __STDC_VERSION__);
#else
    printf("no está definida\n");
#endif
    return 0;
}
