"use client";

import { useId, useState } from "react";
import { CATEGORIES, CATEGORY_CHIP, CATEGORY_LABEL, TITLE_SUGGESTIONS, type Category } from "@/lib/clips";

/** Category picker + title with suggestions for that category. Used on upload and edit. */
export function CategoryAndTitle({
  defaultCategory = "drill",
  defaultTitle = "",
}: {
  defaultCategory?: Category;
  defaultTitle?: string;
}) {
  const [category, setCategory] = useState<Category>(defaultCategory);
  const listId = useId();

  return (
    <>
      <fieldset className="sm:col-span-3">
        <legend className="label mb-2">Category</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <label
              key={c}
              className={`cursor-pointer rounded-full border px-3 py-2 text-sm font-medium transition-colors ${
                category === c ? `border-transparent ${CATEGORY_CHIP[c]}` : "border-line text-muted hover:bg-surface-2"
              }`}
            >
              <input
                type="radio"
                name="category"
                value={c}
                checked={category === c}
                onChange={() => setCategory(c)}
                className="sr-only"
              />
              {CATEGORY_LABEL[c]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="label sm:col-span-3">
        Name
        <input
          name="title"
          required
          maxLength={120}
          defaultValue={defaultTitle}
          list={listId}
          placeholder={`e.g. ${TITLE_SUGGESTIONS[category][0]}`}
          className="field"
        />
        <datalist id={listId}>
          {TITLE_SUGGESTIONS[category].map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
      </label>
    </>
  );
}
