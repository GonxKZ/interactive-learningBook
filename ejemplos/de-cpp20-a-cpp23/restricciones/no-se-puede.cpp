// region: no-se-puede
struct Punto {
    int x = 0;

    int a(this const Punto &yo) const { return yo.x; }
    static int b(this const Punto &yo) { return yo.x; }
    virtual int c(this const Punto &yo) { return yo.x; }
    int d(this const Punto &yo) { return x; }
    int e(int cuanto, this const Punto &yo) { return yo.x + cuanto; }
};
// endregion
