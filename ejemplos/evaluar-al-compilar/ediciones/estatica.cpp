constexpr int f(int n) {
    if (n < 0) { static int fallos = 0; ++fallos; }
    return n;
}
static_assert(f(4) == 4, "");
