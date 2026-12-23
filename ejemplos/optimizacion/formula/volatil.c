unsigned suma(unsigned n) {
    unsigned s = 0;
    for (volatile unsigned i = 0; i < n; i++) s += i;
    return s;
}
