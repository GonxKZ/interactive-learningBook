struct Fuerza {
    virtual float en_reposo() const = 0;
    virtual float en_x(float x) const = 0;
    virtual float en_y(float y) const = 0;
};
const Fuerza &muelle();
