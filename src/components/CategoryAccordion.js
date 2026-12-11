import React from "react";
import { Accordion, Form } from "react-bootstrap";

export default function CategoryAccordion({
  categories = [],
  selectedCategoryIds = [],
  handleCategoryToggle,
  selectedSubCategoryIds = [],
  handleSubCategoryToggle,
  lang = "en",
}) {
  const isSelectedCategory = (id) => selectedCategoryIds.includes(String(id));
  const isSelectedSub = (id) => selectedSubCategoryIds.includes(String(id));

  return (
    <Accordion alwaysOpen>
      {categories
        .filter((c) => c.isEnabled === "Active")
        .map((cat, idx) => {
          const title =
            lang === "hi"
              ? cat.categoryNameHindi || cat.categoryName
              : cat.categoryName;

          const children = (cat.childList || []).filter((x) => x.isEnabled === "Active");

          return (
            <Accordion.Item eventKey={String(idx)} key={cat.id}>
              <Accordion.Header
                onClick={() => handleCategoryToggle && handleCategoryToggle(String(cat.id))}
              >
                {title}
              </Accordion.Header>

              <Accordion.Body>
                {children.length === 0 ? (
                  <div className="text-muted small">No subcategories</div>
                ) : (
                  children.map((sc) => {
                    const label =
                      lang === "hi"
                        ? sc.categoryNameHindi || sc.categoryName
                        : sc.categoryName;

                    return (
                      <Form.Check
                        key={sc.id}
                        type="checkbox"
                        id={`sub-${cat.id}-${sc.id}`}
                        label={label}
                        checked={isSelectedSub(sc.id)}
                        onClick={(e) => e.stopPropagation()} // ✅ checkbox click collapses stop
                        onChange={() =>
                          handleSubCategoryToggle && handleSubCategoryToggle(String(sc.id))
                        }
                        className="mb-2"
                      />
                    );
                  })
                )}
              </Accordion.Body>
            </Accordion.Item>
          );
        })}
    </Accordion>
  );
}
