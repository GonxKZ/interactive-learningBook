#include <stdio.h>

static const unsigned char firma[] = {
#embed "datos.bin" limit(4)
};

int main(void) {
    printf("%zu bytes:", sizeof firma);
    for (size_t i = 0; i < sizeof firma; i++)
        printf(" %d", firma[i]);
    printf("\n");
}
