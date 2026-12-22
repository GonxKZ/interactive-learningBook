#include <stdio.h>

struct dato {
    unsigned x : 3;
    unsigned y : 5;
    unsigned z : 1;
};
struct dato d = {.x = 5, .y = 17, .z = 1};

int main(void) {
    const unsigned char *bytes = (const unsigned char *)&d;
    for (size_t i = 0; i < sizeof d; i++) printf("%02x ", bytes[i]);
    printf(" en binario %08b %08b\n", bytes[0], bytes[1]);
}
