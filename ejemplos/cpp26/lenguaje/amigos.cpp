// un paquete entero de amigos|P2893R3|§11.8.4|__cpp_variadic_friend
template <class... Ts>
class Caja {
    friend Ts...;
    int dentro = 0;
};

struct A {
    int mirar() { return Caja<A, int>{}.dentro; }
};

int main() { return A{}.mirar(); }
