struct Figura {
    virtual double area() const = 0;
    virtual double perimetro() const = 0;
};

// region: suma
double suma(const Figura *f) {
    return f->area() + f->perimetro();
}
// endregion
