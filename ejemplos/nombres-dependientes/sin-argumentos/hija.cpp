template <typename T>
struct Base {
    void avisar() {}
};

template <typename T>
struct Hija : Base<T> {
    void probar() { avisar(); }
};
