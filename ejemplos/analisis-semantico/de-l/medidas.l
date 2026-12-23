estructura Metros { valor: Num }
estructura Pies { valor: Num }

fn sube(altura: Metros) -> Metros {
  devuelve altura con { valor: altura.valor + 100.0 };
}
fn principal() {
  sea pista = Pies { valor: 900.0 };
  escribe(texto(sube(pista).valor));
}
