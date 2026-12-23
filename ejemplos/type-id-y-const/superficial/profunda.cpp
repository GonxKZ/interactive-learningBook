class Vista {
    int* dato_;

public:
    explicit Vista(int* dato) : dato_{dato} {}
    int& valor() { return *dato_; }
    int const& valor() const { return *dato_; }
};

void probar(int& n) {
    Vista vista{&n};
    vista.valor() = 5;

    const Vista solo_mirar{&n};
    solo_mirar.valor() = 6;
}
