struct Entero {
    void operator()(int) const {}
};
struct Texto {
    void operator()(char const*) const {}
};

template <typename... Fs>
struct Segun : Fs... {};

int main() { Segun<Entero, Texto>{}(7); }
