#include <stdint.h>

enum { UNO, SUMA, RESTA, DOBLA, FIN };

int64_t con_switch(const uint8_t *ip, int64_t *cima) {
    for (;;) {
        switch (*ip++) {
        case UNO:
            *cima++ = 1;
            break;
        case SUMA:
            cima--;
            cima[-1] += cima[0];
            break;
        case RESTA:
            cima--;
            cima[-1] -= cima[0];
            break;
        case DOBLA:
            cima[-1] *= 2;
            break;
        case FIN:
            return cima[-1];
        }
    }
}

int64_t con_goto(const uint8_t *ip, int64_t *cima) {
    static const void *const adonde[] = {
        &&uno, &&suma, &&resta, &&dobla, &&fin,
    };
    goto *adonde[*ip++];
uno:
    *cima++ = 1;
    goto *adonde[*ip++];
suma:
    cima--;
    cima[-1] += cima[0];
    goto *adonde[*ip++];
resta:
    cima--;
    cima[-1] -= cima[0];
    goto *adonde[*ip++];
dobla:
    cima[-1] *= 2;
    goto *adonde[*ip++];
fin:
    return cima[-1];
}
