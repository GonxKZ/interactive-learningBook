union vista {
    float real;
    unsigned bits;
};

constexpr unsigned leer(float x) {
    vista v{.real = x};
    return v.bits;
}

static_assert(leer(1.0f) == 0x3f800000);
