static float potencia(float base, int exponente) {
    float r = 1;
    for (int i = 0; i < exponente; i++) r *= base;
    return r;
}

float cubo(float x) { return potencia(x, 3); }
