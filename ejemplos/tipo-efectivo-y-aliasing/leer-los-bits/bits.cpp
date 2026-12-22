#include <bit>
#include <cstring>

unsigned con_molde(float x) { return *reinterpret_cast<unsigned *>(&x); }

unsigned con_memcpy(float x) {
    unsigned bits;
    std::memcpy(&bits, &x, sizeof bits);
    return bits;
}

unsigned con_union(float x) {
    union { float f; unsigned u; } dos = {x};
    return dos.u;
}

unsigned con_bit_cast(float x) { return std::bit_cast<unsigned>(x); }

unsigned byte_a_byte(float x) {
    const auto *b = reinterpret_cast<const unsigned char *>(&x);
    return b[0] | b[1] << 8 | b[2] << 16 | unsigned{b[3]} << 24;
}
