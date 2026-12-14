import { CATEGORY_CHIP, CATEGORY_LABEL, type Category } from "@/lib/clips";

export function CategoryChip({ category }: { category: Category }) {
  return <span className={`chip ${CATEGORY_CHIP[category]}`}>{CATEGORY_LABEL[category]}</span>;
}
