class Hucha {
public:
    explicit Hucha(int euros) : euros_{euros} {}

private:
    int euros_;
};

template <typename T>
int abrir(T) {
    Hucha mia{100};
    return mia.euros_;
}
