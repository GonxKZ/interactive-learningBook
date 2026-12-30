struct Metros { double valor; };
struct Segundos { double valor; };
struct MetrosPorSegundo { double valor; };

inline Metros operator+(Metros a, Metros b) { return {a.valor + b.valor}; }
inline Segundos operator-(Segundos a, Segundos b) { return {a.valor - b.valor}; }
inline Metros operator*(MetrosPorSegundo v, Segundos t) { return {v.valor * t.valor}; }
