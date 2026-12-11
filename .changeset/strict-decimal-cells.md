---
"meteoswiss-mcp": patch
---

A forecast or measurement cell that is not plain decimal text (for example `0x10`, `0b11`, `0o7`, or blank) is now treated as missing instead of being read as 16, 3, 7 or 0.
