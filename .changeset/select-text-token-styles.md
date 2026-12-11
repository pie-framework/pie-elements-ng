---
"@pie-lib/text-select": patch
"@pie-element/select-text": patch
---

fix(text-select): restore token styles under the element theme

Since render-ui 8.1.0 select-text's tokens rendered with none of their styles: no hover fill or focus ring, no selected, highlighted or print border, and unstyled correct, incorrect and missing markings.
