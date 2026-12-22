#include <stdint.h>
#include <stdio.h>
#include <string.h>

int main(void) {
    uint32_t numero = 0x01234567;
    unsigned char bytes[4];

    memcpy(bytes, &numero, 4);
    for (int i = 0; i < 4; i++) {
        printf("%02x ", bytes[i]);
    }
    printf("\n");
}
