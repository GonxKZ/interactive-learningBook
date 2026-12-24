// repartir un objeto en un if|P0963R3|§9.7|
struct Leido {
    int valor;
    bool bien;
    explicit operator bool() const { return bien; }
};

int main() {
    if (auto [valor, bien] = Leido{0, true}) return valor;
    return 1;
}
