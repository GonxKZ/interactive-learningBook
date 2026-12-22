#include <string.h>

unsigned con_molde(float x) {
    return *(unsigned *)&x;
}

unsigned con_memcpy(float x) {
    unsigned bits;
    memcpy(&bits, &x, sizeof bits);
    return bits;
}

union vista {
    float real;
    unsigned bits;
};

unsigned con_union(float x) {
    union vista v;
    v.real = x;
    return v.bits;
}

unsigned con_bytes(float x) {
    const unsigned char *b = (const unsigned char *)&x;
    return b[0] | b[1] << 8 | b[2] << 16 | (unsigned)b[3] << 24;
}
