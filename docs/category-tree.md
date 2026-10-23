# Category Tree Architecture

Priyo Shop supports a two-level category tree designed to keep navigation concise while allowing granular product exploration.

## Overview

- **Broad Categories (Top-Level):**
  Shown in the header navigation menu and footer shop links. These represent major shawl collections (e.g., Winter Shawls, Cotton & Lightweight Shawls, Designer & Party Shawls, Handmade & Traditional Shawls).
- **Specific Categories (Child Categories):**
  Shown on the homepage middle section ("ক্যাটাগরি অনুযায়ী কিনুন"). These represent specific types or fabrics (e.g., Kashmiri, Pashmina, Wool, Silk, Khadi).

## Behaviors

1. **Safe Default (No Tree):**
   If no category has a `parentId` assigned (e.g. initial setup or flat catalog), all categories appear in the menu, homepage, and listings exactly as before. The new grouped behavior activates automatically as soon as a parent-child relationship exists.

2. **Main Menu & Footer:**
   When a tree exists, only top-level broad categories appear in the header navigation bar and the footer shop links, ordered by `position`.
   - Main menu: `[হোম, broad categories..., সব শাল, ৫০০ টাকার নিচে, খুঁজুন]`
   - Footer: `[broad categories..., সব শাল, ৫০০ টাকার নিচে]`

3. **Homepage Middle Section:**
   Displays only specific (child) categories in `position` order. Categories with 0 products remain visible, with the product count badge hidden when `count === 0`.

4. **Broad Category Pages (`/categories/<broad-slug>`):**
   - Shows all products assigned to the broad category AND all products assigned to any of its child categories in a single, bounded database query.
   - Displays a row of quick links to its subcategories above the product listing.

5. **Category Directory Page (`/categories`):**
   Groups specific category cards under each broad category header with a link to view all products in the broad collection.

6. **Admin Management (`/admin/categories`):**
   - Maximum two levels: Parent picker offers only top-level categories.
   - A category cannot be its own parent.
   - A category with child categories cannot be assigned a parent.
   - Deleting a parent category leaves its children as top-level categories (`SetNull`).
   - The table displays a "Parent" column and indents child category names with `↳`.

7. **Setup Script:**
   `node scripts/ops/setup-category-groups.mjs [--dry-run | --apply | --live --apply]` idempotently creates the 4 target broad categories and links existing categories by slug.
