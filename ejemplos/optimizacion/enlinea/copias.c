#ifdef COPIAR
[[gnu::always_inline]] inline
#else
[[gnu::noinline]]
#endif
static float curva(float x) {
    float y = x * x;
    y = y * x + 3 * y - 2;
    y = y / (x + 1) + x;
    return y * y - x / (y + 2);
}

float f1(float x) { return curva(x + 1); }
float f2(float x) { return curva(x + 2); }
float f3(float x) { return curva(x + 3); }
float f4(float x) { return curva(x + 4); }
float f5(float x) { return curva(x + 5); }
float f6(float x) { return curva(x + 6); }
float f7(float x) { return curva(x + 7); }
float f8(float x) { return curva(x + 8); }
