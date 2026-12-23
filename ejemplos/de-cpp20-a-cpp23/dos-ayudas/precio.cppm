// region: precio-modulo
export module precio;
inline int redondea(double x) { return static_cast<int>(x); }
export int precio(double euros) { return redondea(euros); }
// endregion
