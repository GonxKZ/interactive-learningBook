class Fraccion {
public:
    Fraccion(int num, int den) : num_{num}, den_{den} {}
    int denominador() const { return den_; }

private:
    int num_;
    int den_;
};

int main() {
    Fraccion f{3, 4};
    f.den_ = 0;
    return f.denominador();
}
