struct Fraccion {
    long long num, den;
    Fraccion& operator+=(const Fraccion& b) {
        num = num * b.den + b.num * den;
        den *= b.den;
        return *this;
    }
};

// region: suma
Fraccion& operator+(const Fraccion& a, const Fraccion& b) {
    Fraccion r = a;
    r += b;
    return r;
}
// endregion
