const privateFields = new Set([
  "valor", "valor_total", "valor_litro", "valor_unitario", "custo_total", "salario",
  "preco", "preco_unitario", "preco_custo", "ultimo_valor_unitario", "ultimo_valor_total", "pecas_utilizadas"
]);

export function isPrivateField(field: string) {
  return privateFields.has(field);
}
