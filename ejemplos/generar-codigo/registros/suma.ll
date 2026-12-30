; Lo que da el compilador de L para `suma_cuadrados`, con los fallos sin sitio.
@l_presupuesto = external global i64
declare void @l_no_cabe() cold noreturn
declare void @l_agotado() cold noreturn
declare { i64, i1 } @llvm.smul.with.overflow.i64(i64, i64)
declare { i64, i1 } @llvm.sadd.with.overflow.i64(i64, i64)

define i64 @suma_cuadrados(i64 %hasta) {
entrada:
  br label %mira
mira:
  %s = phi i64 [ 0, %entrada ], [ %s2, %paso ]
  %i = phi i64 [ 1, %entrada ], [ %i2, %paso ]
  %sigue = icmp slt i64 %i, %hasta
  br i1 %sigue, label %vuelta, label %fin
vuelta:
  %queda = load i64, ptr @l_presupuesto
  %nada = icmp eq i64 %queda, 0
  br i1 %nada, label %agotado, label %gasta
gasta:
  %menos = sub i64 %queda, 1
  store i64 %menos, ptr @l_presupuesto
  %mul = call { i64, i1 } @llvm.smul.with.overflow.i64(i64 %i, i64 %i)
  %mal = extractvalue { i64, i1 } %mul, 1
  br i1 %mal, label %no_cabe, label %suma
suma:
  %cuadrado = extractvalue { i64, i1 } %mul, 0
  %sum = call { i64, i1 } @llvm.sadd.with.overflow.i64(i64 %s, i64 %cuadrado)
  %peor = extractvalue { i64, i1 } %sum, 1
  br i1 %peor, label %no_cabe, label %paso
paso:
  %s2 = extractvalue { i64, i1 } %sum, 0
  %i2 = add i64 %i, 1
  br label %mira
fin:
  ret i64 %s
no_cabe:
  call void @l_no_cabe()
  unreachable
agotado:
  call void @l_agotado()
  unreachable
}
