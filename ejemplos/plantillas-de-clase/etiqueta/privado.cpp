class Color {
public:
    constexpr explicit Color(int rgb) : rgb_{rgb} {}

private:
    int rgb_;
};

template <Color C>
struct Lapiz {};

Lapiz<Color{0xff0000}> rojo;
