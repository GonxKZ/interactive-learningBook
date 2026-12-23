constexpr int f(int n) {
    try { return n; } catch (...) { return 0; }
}
static_assert(f(4) == 4, "");
