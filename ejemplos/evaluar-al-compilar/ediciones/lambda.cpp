constexpr int f(int n) {
    auto doble = [](int x) { return 2 * x; };
    return doble(n);
}
static_assert(f(4) == 8, "");
