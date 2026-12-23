class Calcula
  prechigh
    left '*' '/'
    left '+' '-'
  preclow
rule
  cuenta : cuenta '+' cuenta { result = val[0] + val[2] }
         | cuenta '-' cuenta { result = val[0] - val[2] }
         | cuenta '*' cuenta { result = val[0] * val[2] }
         | cuenta '/' cuenta { result = val[0] / val[2] }
         | '(' cuenta ')'    { result = val[1] }
         | NUM
end

---- inner
  def lee(texto)
    @fichas = texto.scan(/\d+|\S/).map do |trozo|
      trozo =~ /\d/ ? [:NUM, trozo.to_i] : [trozo, trozo]
    end
    do_parse
  end

  def next_token = @fichas.shift

---- footer
ARGV.each { |texto| puts "#{texto}  →  #{Calcula.new.lee(texto)}" }
