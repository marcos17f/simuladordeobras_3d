import type { Orcamento } from "./types";

export const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Linhas da tabela da proposta: um bloco por etapa, com subtotal. */
export function linhasDaProposta(orc: Orcamento): string[][] {
  return orc.etapas.flatMap((e) => [
    ...e.itens.map((i) => [i.descricao, `${i.quantidade.toLocaleString("pt-BR")} ${i.unidade}`, brl(i.unitario), brl(i.total)]),
    [`Subtotal: ${e.nome}`, "", "", brl(e.total)],
  ]);
}

export type Imagem = { titulo: string; src: string; proporcao: number }; // proporcao = altura / largura

/** Monta o PDF no navegador (imagens do 3D por etapa + tabela de valores). */
export async function gerarProposta(nome: string, orc: Orcamento, imagens: Imagem[]) {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const larg = pdf.internal.pageSize.getWidth() - 30;

  pdf.setFontSize(20);
  const tituloLinhas: string[] = pdf.splitTextToSize(`Proposta: ${nome}`, larg);
  pdf.text(tituloLinhas, 15, 22);
  const yData = 22 + tituloLinhas.length * 8;
  pdf.setFontSize(10);
  pdf.text(`Emitida em ${new Date().toLocaleDateString("pt-BR")}`, 15, yData);

  let y = yData + 9;
  for (const img of imagens) {
    const altImg = Math.min(larg * img.proporcao, 110);
    if (y + altImg + 12 > 285) { pdf.addPage(); y = 20; }
    pdf.setFontSize(12);
    pdf.text(img.titulo, 15, y);
    pdf.addImage(img.src, "JPEG", 15, y + 3, altImg / img.proporcao, altImg);
    y += altImg + 12;
  }

  pdf.addPage();
  autoTable(pdf, {
    startY: 20,
    head: [["Item", "Quantidade", "Unitário", "Total"]],
    body: linhasDaProposta(orc),
    foot: [["Total estimado", "", "", brl(orc.total)]],
    styles: { fontSize: 9 },
    columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" } },
  });
  const fim = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  pdf.setFontSize(8);
  const aviso: string[] = pdf.splitTextToSize("Estimativa para conversa inicial, baseada em preços e consumos informados pelo profissional. Não substitui o levantamento do responsável técnico.", larg);
  let ya = fim + 8;
  if (ya + aviso.length * 4 > 285) { pdf.addPage(); ya = 20; } // o aviso legal não pode ficar fora da página
  pdf.text(aviso, 15, ya);
  pdf.save(`proposta-${nome.replace(/[^\w-]+/g, "_")}.pdf`);
}
