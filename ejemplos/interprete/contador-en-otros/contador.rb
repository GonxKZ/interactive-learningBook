def contador
  n = 0
  -> { n = n + 1 }
end

a = contador
b = contador
a.call
a.call
puts "a: #{a.call}, b: #{b.call}"
