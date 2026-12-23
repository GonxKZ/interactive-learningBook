class Fraccion {
public:
    int de(int total) const;
    void cambiar(int num);

private:
    int num_ = 0;
    int den_ = 1;
};

int Fraccion::de(int total) const {
    return total * num_ / den_;
}

void Fraccion::cambiar(int num) {
    num_ = num;
}

struct fraccion {
    int num;
    int den;
};

int fraccion_de(const struct fraccion *esta, int total) {
    return total * esta->num / esta->den;
}
