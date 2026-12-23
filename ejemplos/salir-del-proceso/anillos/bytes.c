#include "anillo.h"

int main(void) {
    Entrada e = {
        .opcode = IORING_OP_WRITE,
        .fd = 1,
        .off = 4096,
        .addr = 0x7f1122334455, // una dirección inventada
        .len = 5,
        .user_data = 2019,
    };
    const unsigned char *b = (const unsigned char *)&e;
    for (size_t i = 0; i < sizeof e; i++)
        printf("%02x%s", b[i], i % 16 == 15 ? "\n" : i % 4 == 3 ? "  " : " ");
}
