#include <string.h>

float con_molde(const unsigned char *red) {
    return *(const float *)(red + 1);
}

float con_union(const unsigned char *red) {
    union {
        unsigned char bytes[4];
        float real;
    } v;
    for (int i = 0; i < 4; i++)
        v.bytes[i] = red[1 + i];
    return v.real;
}

float con_memcpy(const unsigned char *red) {
    float real;
    memcpy(&real, red + 1, sizeof real);
    return real;
}
