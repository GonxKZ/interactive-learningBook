estructura Punto { x: Num, y: Num }
estructura Tramo { de: Punto, a: Punto }

fn sigue(t: Tramo) -> Tramo {
    devuelve Tramo { de: t.a, a: t.a con { x: t.a.x + 1.0 } };
}

fn principal() {
    sea casa = Punto { x: 0.0, y: 0.0 };
    var t = Tramo { de: casa, a: casa con { x: 1.0 } };
    para i en 0..20 {
        t = sigue(t);
    }
    escribe("acaba en x = " ++ texto(t.a.x));
}
