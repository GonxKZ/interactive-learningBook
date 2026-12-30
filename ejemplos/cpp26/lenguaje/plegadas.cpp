// comparar restricciones plegadas|P2963R3|§13.5.2.5|
template <class T>
concept Tiene = sizeof(T) > 0;
template <class T>
concept Poco = Tiene<T> && sizeof(T) < 100;

template <class... Ts>
    requires(Tiene<Ts> && ...)
int cual(Ts...) { return 1; }
template <class... Ts>
    requires(Poco<Ts> && ...)
int cual(Ts...) { return 0; }

int main() { return cual(1, 2); }
