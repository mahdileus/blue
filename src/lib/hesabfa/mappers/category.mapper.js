export function flattenHesabfaCategories(root) {
  if (!root) return [];

  const result = [];

  function walk(node, parentPath = null, level = 0) {
    if (!node) return;

    const current = {
      name: node.Name?.trim() || "",
      fullPath: node.FullPath?.trim() || "",
      parentPath,
      level,
    };

    result.push(current);

    const children = Array.isArray(node.Children)
      ? node.Children
      : [];

    for (const child of children) {
      walk(
        child,
        current.fullPath,
        level + 1
      );
    }
  }

  walk(root);

  return result;
}