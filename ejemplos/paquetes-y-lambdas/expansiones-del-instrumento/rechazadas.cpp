struct V {
    V(int = 0) {}
};
V operator+(V, V);
V operator-(V, V);
V operator*(V, V);
V f(auto...);
V g(auto...);

template <class... Ts>
V probar(V x, Ts... n) {
    return EXPRESION;
}

int main() { probar(V{}, V{}, V{}, V{}); }
