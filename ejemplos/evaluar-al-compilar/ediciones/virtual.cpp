struct Forma {
    constexpr virtual int lados() const { return 0; }
};
struct Triangulo : Forma {
    constexpr int lados() const override { return 3; }
};
constexpr int f(const Forma& forma) { return forma.lados(); }
static_assert(f(Triangulo{}) == 3, "");
